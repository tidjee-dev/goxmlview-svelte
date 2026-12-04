import { evaluate, type ExprValue, type Lookup } from './expression.js';
import type { Translator } from './i18n.js';
import type { Binding, PropertyValue, RuntimeNode } from './types.js';

/**
 * Runtime value resolution (Phase 6.2). The single home of the
 * `PropertyValue` kind-switch, so `.svelte` files stay declarative
 * and no component can implement a kind slightly differently.
 *
 * - Every `kind` from the contract is handled; unknown kinds warn and
 *   resolve to `undefined` (the property is ignored — forward-compat).
 * - `translation` resolves through the app's `Translator` (no
 *   recompilation on language switch). Without one, the key itself
 *   is returned — the same debuggable default as `createTranslator`.
 * - `expression` evaluates with exact Go-mirrored semantics; malformed
 *   sources throw `ExpressionError` (a producer bug — the compiler
 *   validates upstream, so this surfaces loudly instead of hiding).
 * - Nothing here touches the DOM, Tailwind, or shadcn: unit-testable.
 */

/** What `resolve.ts` may read. All fields optional — absent reads as missing (null), never throws. */
export interface ResolutionScope {
  data?: unknown;
  ui?: Record<string, unknown>;
  state?: Record<string, unknown>;
  user?: unknown;
  permissions?: unknown;
  env?: unknown;
  translator?: Translator;
  datasets?: Record<string, Record<string, unknown>[]>;
}

const READABLE_ROOTS = new Set(['data', 'ui', 'user', 'permissions', 'state', 'env']);

/**
 * Build an expression `Lookup` over live scope objects. Components
 * must call this inside `$derived` against the `$state` proxies, so
 * Svelte tracks the accessed properties and re-evaluates exactly the
 * expressions that depend on changed state. (The test-only
 * `fromObject` helper tracks nothing — never use it for rendering.)
 */
export function createLookup(scope: ResolutionScope): Lookup {
  const roots: Record<string, unknown> = {
    data: scope.data,
    ui: scope.ui,
    user: scope.user,
    permissions: scope.permissions,
    state: scope.state,
    env: scope.env
  };
  return (path: string[]): unknown => {
    const head = path[0];
    if (head === undefined || !READABLE_ROOTS.has(head)) return undefined;
    let cur: unknown = roots[head];
    for (const seg of path.slice(1)) {
      if (typeof cur !== 'object' || cur === null) return undefined;
      cur = (cur as Record<string, unknown>)[seg];
      if (cur === undefined) return undefined;
    }
    return cur;
  };
}

/**
 * Contract truthiness (§8.3) for already-evaluated values: falsy is
 * exactly `false`, `null`, `0`, `""` — everything else is truthy.
 * Domain is `ExprValue` (what `evaluate` yields); missing references
 * already arrive as `null` via the lookup, never as `undefined`.
 */
export function isTruthyValue(v: ExprValue): boolean {
  return v !== false && v !== null && v !== 0 && v !== '';
}

/** Resolve one named property of a node. Absent → `undefined`. Unknown kind → warn + `undefined`. */
export function resolveProperty(
  node: RuntimeNode,
  name: string,
  scope: ResolutionScope
): string | number | boolean | null | undefined {
  const prop: PropertyValue | undefined = node.properties[name];
  if (prop === undefined) return undefined;
  switch (prop.kind) {
    case 'string':
    case 'integer':
    case 'boolean':
    case 'enum':
      return prop.value ?? null;
    case 'translation': {
      if (prop.key === undefined) return null;
      return (scope.translator ?? ((k: string): string => k))(prop.key);
    }
    case 'expression': {
      if (typeof prop.source !== 'string') return null;
      return evaluate(prop.source, createLookup(scope));
    }
    case 'dataset':
      return prop.name ?? null;
    case 'field':
      return prop.path ?? null;
    case 'action':
      return prop.name ?? null;
    default:
      console.warn(
        `[goxmlview-svelte] ignoring property ${JSON.stringify(name)} with unknown kind ${JSON.stringify((prop as PropertyValue).kind)}`
      );
      return undefined;
  }
}

/**
 * `visible` gate (owned by `GxvNode`, not by each component).
 * Absent → visible. `expression` → truthiness of the result.
 * `boolean` → the literal (leniency for hand-built fixtures).
 * Anything else → warn and treat as visible (ignore the property).
 */
export function isVisible(node: RuntimeNode, scope: ResolutionScope): boolean {
  const prop = node.properties['visible'];
  if (prop === undefined) return true;
  if (prop.kind === 'expression' && typeof prop.source === 'string') {
    return isTruthyValue(evaluate(prop.source, createLookup(scope)));
  }
  if (prop.kind === 'boolean') return prop.value === true;
  console.warn(
    `[goxmlview-svelte] ignoring non-expression "visible" of kind ${JSON.stringify((prop as PropertyValue).kind)}`
  );
  return true;
}

/**
 * `disabled` gate for actionable components. Absent → enabled.
 * Same leniency and warn-and-default rules as {@link isVisible}.
 */
export function isDisabled(node: RuntimeNode, scope: ResolutionScope): boolean {
  const prop = node.properties['disabled'];
  if (prop === undefined) return false;
  if (prop.kind === 'expression' && typeof prop.source === 'string') {
    return isTruthyValue(evaluate(prop.source, createLookup(scope)));
  }
  if (prop.kind === 'boolean') return prop.value === true;
  console.warn(
    `[goxmlview-svelte] ignoring non-expression "disabled" of kind ${JSON.stringify((prop as PropertyValue).kind)}`
  );
  return false;
}

/**
 * Read a binding for display. `ref` is evaluated as an expression:
 * one-way accepts any readable expression, two-way refs are bare
 * `ui.*`/`state.*` references (enforced upstream by the validator).
 * Missing references read as `null`, never throw.
 */
export function readBindingValue(binding: Binding, scope: ResolutionScope): ExprValue {
  return evaluate(binding.ref, createLookup(scope));
}

// Writable targets: exactly `ui.<path>` or `state.<path>` (§9). No
// operators, no literals, no other namespace — anything else is a
// producer bug the validator should already have rejected.
const WRITABLE_REF = /^(ui|state)\.[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*$/;

/**
 * Write a user edit back to frontend-owned state. Creates
 * intermediate objects (`state.form.name` works from `{}`). Returns
 * `true` on write, `false` (plus `console.warn`) when the target is
 * not a writable `ui.*`/`state.*` path or the path crosses a
 * non-object (arrays included — out of contract). NEVER writes
 * `data.*`: business mutations go through actions.
 */
export function writeBindingValue(ref: string, value: unknown, scope: ResolutionScope): boolean {
  if (!WRITABLE_REF.test(ref)) {
    console.warn(
      `[goxmlview-svelte] ignoring write to non-writable binding target ${JSON.stringify(ref)} (two-way bindings target ui.* / state.* only)`
    );
    return false;
  }
  const segments = ref.split('.');
  const root = segments[0] === 'ui' ? scope.ui : scope.state;
  if (typeof root !== 'object' || root === null) {
    console.warn(`[goxmlview-svelte] ignoring write to ${JSON.stringify(ref)} (no writable scope provided)`);
    return false;
  }
  let cur: Record<string, unknown> = root;
  for (const seg of segments.slice(1, -1)) {
    const next = cur[seg];
    if (next === undefined) {
      const child: Record<string, unknown> = {};
      cur[seg] = child;
      cur = child;
    } else if (typeof next === 'object' && next !== null && !Array.isArray(next)) {
      cur = next as Record<string, unknown>;
    } else {
      console.warn(
        `[goxmlview-svelte] ignoring write to ${JSON.stringify(ref)} (path crosses a non-object value)`
      );
      return false;
    }
  }
  cur[segments[segments.length - 1]!] = value;
  return true;
}

/**
 * Resolve a `field` path (`email`, `address.city`) against a dataset
 * row. Missing segments and non-object crossings read as `undefined`
 * (the component renders empty), never throw.
 */
export function resolveFieldPath(path: string, row: unknown): unknown {
  if (path === '') return undefined;
  let cur: unknown = row;
  for (const seg of path.split('.')) {
    if (typeof cur !== 'object' || cur === null) return undefined;
    cur = (cur as Record<string, unknown>)[seg];
    if (cur === undefined) return undefined;
  }
  return cur;
}
