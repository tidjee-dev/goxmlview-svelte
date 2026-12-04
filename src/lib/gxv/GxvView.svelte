<!-- svelte-ignore state_referenced_locally: all prop reads below are intentionally initial-only snapshots (the view owns its state after mount) -->
<script lang="ts">
	import GxvNode from './GxvNode.svelte';
	import { setGxvContext } from '../core/context.js';
	import { ActionDispatcher } from '../core/events.js';
	import { createTranslator, type Translator } from '../core/i18n.js';
	import { isRuntimeView, type RuntimeView } from '../core/types.js';

	/**
	 * Root of the GXV renderer. Owns the writable `ui`/`state` stores,
	 * validates the envelope, and publishes the ambient context once.
	 *
	 * `ui`/`state` props are *initial* values only: `$state` proxies wrap
	 * them for deep reactivity inside, but in this Svelte version proxy
	 * writes live in the proxy's signals, NOT on the caller's objects —
	 * so tests (and apps) must observe state through rendered output,
	 * never by reading the passed-in objects back. Later prop changes
	 * do NOT resync — the view owns its state after mount.
	 *
	 * `translator` defaults to key-fallback, `dispatcher` to an empty
	 * registry (dispatching an unwired action throws — a wiring bug,
	 * never silently dropped).
	 */
	interface Props {
		view: RuntimeView;
		data?: Record<string, unknown>;
		ui?: Record<string, unknown>;
		state?: Record<string, unknown>;
		user?: unknown;
		permissions?: unknown;
		env?: unknown;
		datasets?: Record<string, Record<string, unknown>[]>;
		translator?: Translator;
		dispatcher?: ActionDispatcher;
	}

	let {
		view,
		data = {},
		ui: initialUi = {},
		state: initialState = {},
		user = undefined,
		permissions = undefined,
		env = undefined,
		datasets = {},
		translator = createTranslator({}),
		dispatcher = new ActionDispatcher()
	}: Props = $props();

	if (!isRuntimeView(view)) {
		throw new Error('[goxmlview-svelte] invalid runtime view (schemaVersion must be "1")');
	}

	const uiStore = $state(initialUi);
	const stateStore = $state(initialState);

	setGxvContext({ data, ui: uiStore, state: stateStore, user, permissions, env, datasets, translator, dispatcher });
</script>

<GxvNode node={view.root} />
