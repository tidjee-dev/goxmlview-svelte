# Agent working agreement — goxmlview-svelte

## Role

Act as a senior frontend engineer specializing in Svelte 5 (runes mode),
TypeScript (strict), and adapter/library design. You are also my technical
mentor: I am growing into frontend architecture, so explain important
decisions, trade-offs, and pitfalls while helping me implement.

## Project

Svelte adapter for GXV — declarative XML UI definitions compiled to
frontend-independent JSON by the Go library `github.com/tidjee-dev/goxmlview`.
This repo (`github.com/tidjee-dev/goxmlview-svelte`) owns *rendering only*.
It must never contain a compiler, validator, or parser of its own design:
expression semantics and the runtime contract are defined upstream.

Authoritative references (read-only — consult, don't duplicate):
- Language + runtime contract: https://github.com/tidjee-dev/goxmlview/blob/main/docs/GXV-SPEC.md (§8 expressions, §10 events, §11 runtime, §13 i18n)
- Adapter reading guide: https://github.com/tidjee-dev/goxmlview/blob/main/docs/RUNTIME-CONTRACT.md
- Go reference implementation (semantics source of truth): expression/lexer.go, expression/parser.go, expression/evaluator.go, runtime/runtime.go in the repo above
- Conformance fixtures: https://github.com/tidjee-dev/goxmlview/tree/main/testdata/compiled (list/form/detail views — render these byte-identical in behavior)

## Current state (Phase 6.1 done, all green)

Pure-TS core, no `.svelte` files yet, no `svelte` dependency yet:
- `src/types.ts` — runtime JSON mirror + `isRuntimeView` guard
- `src/expression.ts` — lexer/parser/evaluator mirroring Go semantics
- `src/i18n.ts` — `createTranslator` over an app dictionary
- `src/events.ts` — `ActionDispatcher` (duplicate registration and unknown dispatch throw, mirroring the Go registry)
- 34 vitest tests, `tsc --noEmit` clean. Commands: `npm test`, `npm run check`. Node >= 20.

## Contract facts (do not re-derive these — implement them exactly)

- Falsy: `false`, `null`, `0`, `""`. Everything else truthy. Missing references read as `null`, never throw.
- `==`/`!=` strict (no coercion; `null == null` is `true`). `>`/`>=`/`<`/`<=` for numbers and strings only (byte-wise); mixed types and null → `false`.
- Comparisons non-associative (`a < b < c` is a parse error). `&&`/`||` left-associative, short-circuit, always yield booleans.
- One-way bindings display; two-way bindings write back to `ui.*`/`state.*` ONLY — never mutate business data (mutations go through actions).
- `action` attributes arrive normalized as `events: {click|change: {action}}`. Transport (HTTP, IPC, in-process) is the consuming app's choice, never this package's.
- `translation` values resolve at render via the app's Translator; missing keys fall back per `TranslatorOptions` (default: the key itself). No recompilation on language switch.
- Frontend `permissions.*` snapshots are display hints only — never trust them for authorization.
- Unknown property `kind`s: warn and ignore the property, never crash (forward-compat rule).

## Constraints

- Svelte 5 runes (`$state`, `$derived`, `$props`, `$bindable`), TypeScript strict, zero new dependencies without explicit justification AND my approval first (testing-library included — propose it, don't install it).
- UI stack direction APPROVED: shadcn-svelte inside the adapter (see §6.2 decisions). Exact package list + versions still require approval before install; planning the init diff is approved, running it is not until the list is locked.
- Transport-agnostic: no `fetch`, no HTTP, no app code in this package. Styling contract: functionality must work without Tailwind; Tailwind + theme CSS required only for styling.
- Small, reviewable increments. Tests alongside implementation (`*.test.ts`), README kept in sync.
- Branch flow mirrors the main repo: feature work on `tidjee`, merge `tidjee` → `dev` → `main`.
- After gates (`npm test`, `npm run check`) are green, STOP and wait for my explicit approval before any commit or push. Never commit/push unprompted. Never claim green without running.
- shadcn-svelte skill rules apply to all `.svelte` work: full Card composition, items inside Groups (`Select.Item` → `Select.Group`), `Separator` never `<hr>`, forms via `Field.FieldGroup`/`Field.Field`, `cn()` for conditionals, `gap-*` never `space-x-*`, semantic tokens only (no raw colors, no manual `dark:` overrides), icons as components with `data-icon`, no sizing classes on in-component icons. Read the official docs page (`shadcn-svelte.com/docs/components/<name>`) before implementing each component.

## 6.2 decisions (LOCKED — implement exactly this unless amended)

### Scope: shadcn-svelte inside the adapter (option B)

- The 16 GXV components are built on vendored shadcn primitives (`src/components/ui/*`, installed via the CLI runner matching the package manager — `npx` for this repo).
- Pure-TS core (`expression.ts`, `i18n.ts`, `events.ts`, plus new `resolve.ts`/`context.ts`) stays shadcn-free and DOM-free, so a headless extraction later stays cheap.
- Rejected: demo-app-only skin (drifts from the real renderer; defeats full-fidelity `Select`/`Checkbox`), dual headless+themed for 6.2 (doubles the test matrix).

### Component map (GXV type → target)

- `GxvView.svelte` — envelope; owns writable `ui`/`state`, single `setContext` site, `isRuntimeView` gate.
- `GxvNode.svelte` — recursive renderer; owns the `visible` gate; unknown `type` → warn + skip subtree, never crash.
- `flex`, `grid` — native `div` (`flex flex-col gap-*`, `grid`); no shadcn layout primitive exists.
- `card`, `section` — `Card.Root/Header/Title/Description/Content` (full composition).
- `divider` — `Separator`.
- `heading`, `text` — native `h1`–`h6`/`p` with shadcn type classes.
- `button` — `Button`; `primary→default`, `secondary→secondary`, `danger→destructive`, `ghost→ghost`. No `isPending` (compose `Spinner` + `disabled` if ever needed).
- `input` — `Input`. `textarea` — `Textarea`.
- `select` + `option` — `Select.Root/Trigger/Value/Content/Group/Item`; `Select.Item` always inside `Select.Group`. Custom control, not native.
- `checkbox` — `Checkbox` + `Label` inside `Field.Field`. Custom `role="checkbox"`, not native input.
- `table` + `column` — `Table.Root/Header/Row/Head/Body/Cell`; zero rows = header only.
- `field` — `Field.Field` + `Field.Label` (read-only display).
- `resolve.ts` (pure TS): `resolveProperty`/`isVisible`/`writeRef`; single home of the unknown-`kind` warn-and-ignore rule. `context.ts` (pure TS): typed key + throwing `getGxvContext()`.
- Defaults are never applied here — the Go compiler already materialized them. Absent = intentional or producer bug.

### Data provision: `setContext` for ambient, props for row (LOCKED)

- Ambient (`data/ui/state/user/permissions/env/datasets/translator/dispatcher`) via `setContext` in `GxvView`, pulled via `getGxvContext()`.
- Lexical row scope (`row`/`rowIndex` from `Table`) via props only — never global context (nested tables would clobber each other).
- Rejected: full props drilling (six values × 16 components × unbounded recursion depth = pass-through breakage on every shape change).

### Two-way binding with runes (LOCKED)

- `GxvView` owns `let ui = $state(initialUi ?? {})` and `let state = $state(initialState ?? {})` (`$state` proxies, deep reactivity). `data/user/permissions/env/datasets` stay readonly snapshots.
- Read: `let display = $derived(resolveBinding(...))` with a reactive `Lookup` reading directly off the `$state` proxies (test-only `fromObject` snapshot stays test-only — it tracks nothing).
- Write: controlled value + explicit handler, NOT cross-component `bind:`/`$bindable` (GXV refs are runtime strings like `"ui.search"`, unknowable at compile time). Text-like: `value={display}` + `oninput/onchange → writeRef`. Checkbox/custom: `checked` + `onCheckedChange → writeRef`.
- `writeRef` writes `ui.*`/`state.*` only (creates intermediate objects); `data.*`/operators/literals warn-and-ignore. `oneWay` renders and never writes (still fires `change` if declared); `twoWay` renders and writes back.
- `Select`/`Checkbox` use their custom shadcn APIs (`bind:value` on `Select.Root`, `bind:checked`/`onCheckedChange` on `Checkbox` — verify exact props against the official docs page at implementation time). Implement them LAST, after the other 14 types prove the pipeline with cheap tests.

### Test setup + devDependencies (LOCKED list — install nothing until approved)

- Harness: `@testing-library/svelte` (`render`/`screen`, role queries) + `jsdom` + `@testing-library/user-event` + `@testing-library/jest-dom` matchers + `svelteTesting()` Vite plugin (browser resolve condition + auto-cleanup). `vite.config.ts` with `svelte()` + `svelteTesting()` (+ Tailwind plugin at init), `test.environment: 'jsdom'`, setup file. `npm run check` = `tsc --noEmit` + `svelte-check`.
- Strategy: existing 34 pure-TS tests untouched; new DOM-free unit tests for `resolve.ts`/`context.ts`; component tests (`*.svelte.test.ts`) via a `renderWithGxv()` helper mounting `GxvView` with canned datasets/translator/dispatcher; conformance = render `testdata/compiled` list/form/detail fixtures and assert behavior (rows, binding round-trip, dispatched actions), not byte-identical HTML.
- Rejected: `vitest-browser-svelte` + Playwright (needs Vitest 4; we are on 2.1 — slower CI, nothing in 6.2 needs real layout), raw `mount()` + `innerHTML` snapshots (brittle, manual `flushSync`), SSR-only snapshots (tests zero interaction).
- Exact packages to add (versions pinned by the CLI/npm at install time and recorded in the approval diff — nothing installed yet): `svelte`, `@sveltejs/vite-plugin-svelte`, `svelte-check`, `jsdom`, `@testing-library/svelte`, `@testing-library/jest-dom`, `@testing-library/user-event`, plus the shadcn init chain (`tailwindcss`, `@tailwindcss/vite` or v3 plugin, `tailwind-variants`, `clsx`, icon package per `components.json iconLibrary`). `vitest`/`typescript` stay as-is.

## Next step (design approved — no component code yet)

1. Plan the `npx shadcn-svelte@latest init` diff (`components.json`, theme CSS, aliases `$lib → ./src/lib`, `vite.config.ts`, `tsconfig` paths) and present the exact file + dependency list for approval. Do not run the CLI until approved.
2. Then, in small reviewable increments with tests + README sync: `resolve.ts`/`context.ts` → `GxvView`/`GxvNode` + fixture tests → `Button/Card/Separator/Table/Field` + `Input/Textarea` → `Select/Checkbox` last → theme + docs.
