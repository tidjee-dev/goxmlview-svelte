import { getContext, setContext } from 'svelte';
import type { ActionDispatcher } from './events.js';
import type { Translator } from './i18n.js';

/**
 * Ambient GXV render state (Phase 6.2). Provided once by `GxvView`
 * via {@link setGxvContext}; every leaf component pulls it with
 * {@link getGxvContext}. Row scope (`table` iteration) is NOT part
 * of this context — it travels as plain props, because it is lexical
 * to a subtree, not ambient to the whole view.
 *
 * `ui`/`state` are the writable `$state` proxies owned by `GxvView`.
 * Everything else is a read-only snapshot owned by the application.
 */
export interface GxvContext {
  data: Record<string, unknown>;
  ui: Record<string, unknown>;
  state: Record<string, unknown>;
  user: unknown;
  permissions: unknown;
  env: unknown;
  datasets: Record<string, Record<string, unknown>[]>;
  translator: Translator;
  dispatcher: ActionDispatcher;
}

const key = Symbol('gxv-context');

/** Publish the ambient context. Call once, in `GxvView`, during init. */
export function setGxvContext(ctx: GxvContext): void {
  setContext(key, ctx);
}

/**
 * Read the ambient context. Throws outside `GxvView`: rendering a GXV
 * node without a provider is always a wiring bug, never intent —
 * same philosophy as `ActionDispatcher` throwing on unknown actions.
 */
export function getGxvContext(): GxvContext {
  const ctx = getContext<GxvContext | undefined>(key);
  if (ctx === undefined) {
    throw new Error('getGxvContext must be used inside <GxvView> (no GXV context found)');
  }
  return ctx;
}
