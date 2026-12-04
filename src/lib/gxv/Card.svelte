<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import GxvNode from './GxvNode.svelte';
	import { getGxvContext } from '../core/context.js';
	import { resolveProperty } from '../core/resolve.js';
	import { gapClass } from './layout.js';
	import type { RuntimeNode } from '../core/types.js';

	/**
	 * Titled container. Neither title nor neither-less state is an
	 * error: untitled cards render children only (full composition —
	 * header only exists when there is a title).
	 */
	interface Props {
		node: RuntimeNode;
		row?: unknown;
		rowIndex?: number;
	}

	let { node, row, rowIndex }: Props = $props();
	const ctx = getGxvContext();

	const title = $derived(String(resolveProperty(node, 'title', ctx) ?? ''));
	const contentClass = $derived(['flex', 'flex-col', gapClass(resolveProperty(node, 'gap', ctx))].filter(Boolean).join(' '));
</script>

<Card.Root>
	{#if title}
		<Card.Header>
			<Card.Title>{title}</Card.Title>
		</Card.Header>
	{/if}
	<Card.Content class={contentClass}>
		{#each node.children as child}
			<GxvNode node={child} {row} {rowIndex} />
		{/each}
	</Card.Content>
</Card.Root>
