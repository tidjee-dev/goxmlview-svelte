<!-- svelte-ignore state_referenced_locally: the dispatcher is intentionally an initial snapshot, rebuilt explicitly in selectFixture -->
<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { GxvView } from '../../src/lib/index.js';
	import {
		DATASETS,
		DETAIL_PERMISSIONS,
		DETAIL_RECORD,
		initialStateFor,
		initialUiFor,
		loadFixture,
		loggingDispatcher,
		translatorFor,
		type FixtureId,
		type Locale
	} from './demo-data.js';

	/**
	 * Fixture preview: switch views, switch languages, watch actions land.
	 * Language switch remounts with a fresh Translator — the compiled
	 * JSON is untouched (no recompilation, no refetch). It also resets
	 * ephemeral ui/state; a state-preserving switch is a follow-up.
	 */
	let fixture = $state<FixtureId>('list');
	let locale = $state<Locale>('en');
	let resetKey = $state(0);
	const log: string[] = $state([]);
	let dispatcher = $state(loggingDispatcher(loadFixture(fixture), log));

	const view = $derived(loadFixture(fixture));
	const translator = $derived(translatorFor(locale));
	const data = $derived(fixture === 'detail' ? DETAIL_RECORD : {});
	const permissions = $derived(fixture === 'detail' ? DETAIL_PERMISSIONS : undefined);

	function selectFixture(id: FixtureId): void {
		fixture = id;
		log.length = 0;
		dispatcher = loggingDispatcher(loadFixture(id), log);
	}

	function selectLocale(next: Locale): void {
		locale = next;
		resetKey += 1;
	}

	function resetView(): void {
		log.length = 0;
		resetKey += 1;
	}

	const FIXTURES: FixtureId[] = ['list', 'form', 'detail'];
	const LOCALES: Locale[] = ['en', 'fr'];
</script>

<div class="mx-auto flex max-w-5xl flex-col gap-6 p-6">
	<header class="flex flex-wrap items-center gap-2">
		<h1 class="mr-4 text-xl font-semibold">GXV Preview</h1>
		{#each FIXTURES as id}
			<Button variant={fixture === id ? 'default' : 'outline'} onclick={() => selectFixture(id)}>
				{id}
			</Button>
		{/each}
		<span class="mx-2 text-muted-foreground">·</span>
		{#each LOCALES as l}
			<Button variant={locale === l ? 'default' : 'outline'} onclick={() => selectLocale(l)}>
				{l}
			</Button>
		{/each}
	</header>

	<main class="flex flex-col gap-6 md:flex-row">
		<section class="min-w-0 flex-1 rounded-lg border p-4" aria-label="Rendered view">
			{#key `${fixture}-${locale}-${resetKey}`}
				<GxvView
					{view}
					{data}
					ui={initialUiFor(fixture)}
					state={initialStateFor(fixture)}
					{permissions}
					datasets={DATASETS}
					{translator}
					{dispatcher}
				/>
			{/key}
		</section>

		<aside class="flex w-full flex-col gap-3 md:w-72" aria-label="Action log">
			<div class="flex items-center justify-between">
				<h2 class="text-sm font-semibold">Dispatched actions</h2>
				<Button variant="ghost" onclick={resetView}>Reset view</Button>
			</div>
			{#if log.length === 0}
				<p class="text-sm text-muted-foreground">Interact with the view — every dispatched action lands here.</p>
			{:else}
				<ol class="flex flex-col gap-1 text-sm">
					{#each log as entry, i (i)}
						<li class="rounded bg-muted px-2 py-1 font-mono text-xs">{entry}</li>
					{/each}
				</ol>
			{/if}
			<p class="text-xs text-muted-foreground">
				Transport is the app's choice: this demo just records. Locale switches remount with a fresh
				Translator; the compiled definition is never recompiled or refetched.
			</p>
		</aside>
	</main>
</div>
