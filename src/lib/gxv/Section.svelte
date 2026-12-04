<script lang="ts">
	import Card from './Card.svelte';
	import type { RuntimeNode } from '../core/types.js';

	/**
	 * Semantic grouping (§6.1: same shape as card). The adapter renders
	 * it as a card — visual treatment is the adapter's choice.
	 */
	interface Props {
		node: RuntimeNode;
		row?: unknown;
		rowIndex?: number;
	}

	let { node, row, rowIndex }: Props = $props();
</script>

<Card {node} {row} {rowIndex} />
