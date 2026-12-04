<script lang="ts">
	import GxvNode from './GxvNode.svelte';
	import { getGxvContext } from '../core/context.js';
	import { resolveProperty } from '../core/resolve.js';
	import { gapClass, gridColsClass, spanClass } from './layout.js';
	import type { RuntimeNode } from '../core/types.js';

	/**
	 * N equal tracks, children auto-placed in document order. A child
	 * carrying `span` gets a `col-span-N` wrapper; children without one
	 * render unwrapped (no pointless DOM).
	 */
	interface Props {
		node: RuntimeNode;
		row?: unknown;
		rowIndex?: number;
	}

	let { node, row, rowIndex }: Props = $props();
	const ctx = getGxvContext();

	const classes = $derived(
		['grid', gridColsClass(resolveProperty(node, 'columns', ctx)), gapClass(resolveProperty(node, 'gap', ctx))]
			.filter(Boolean)
			.join(' ')
	);
</script>

<div class={classes}>
	{#each node.children as child}
		{@const span = spanClass(resolveProperty(child, 'span', ctx))}
		{#if span}
			<div class={span}>
				<GxvNode node={child} {row} {rowIndex} />
			</div>
		{:else}
			<GxvNode node={child} {row} {rowIndex} />
		{/if}
	{/each}
</div>
