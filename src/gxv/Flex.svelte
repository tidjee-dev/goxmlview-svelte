<script lang="ts" module>
	// Full class-name literals (never constructed dynamically) so the
	// Tailwind scanner finds them. Absent/invalid values yield NO class
	// (never an adapter default): a broken layout is a loud producer bug.
	const DIRECTION = { vertical: 'flex-col', horizontal: 'flex-row' } as const;
	const ALIGN = { start: 'items-start', center: 'items-center', end: 'items-end', stretch: 'items-stretch' } as const;
	const JUSTIFY = {
		start: 'justify-start',
		center: 'justify-center',
		end: 'justify-end',
		between: 'justify-between',
		around: 'justify-around'
	} as const;
	const GAP: Record<string, string> = {
		'0': 'gap-0',
		'1': 'gap-1',
		'2': 'gap-2',
		'3': 'gap-3',
		'4': 'gap-4',
		'5': 'gap-5',
		'6': 'gap-6',
		'7': 'gap-7',
		'8': 'gap-8',
		'9': 'gap-9',
		'10': 'gap-10',
		'11': 'gap-11',
		'12': 'gap-12'
	};
</script>

<script lang="ts">
	import GxvNode from './GxvNode.svelte';
	import { getGxvContext } from '../context.js';
	import { resolveProperty } from '../resolve.js';
	import type { RuntimeNode } from '../types.js';

	interface Props {
		node: RuntimeNode;
		row?: unknown;
		rowIndex?: number;
	}

	let { node, row, rowIndex }: Props = $props();
	const ctx = getGxvContext();

	const classes = $derived(
		[
			'flex',
			DIRECTION[String(resolveProperty(node, 'direction', ctx) ?? '') as keyof typeof DIRECTION] ?? '',
			ALIGN[String(resolveProperty(node, 'align', ctx) ?? '') as keyof typeof ALIGN] ?? '',
			JUSTIFY[String(resolveProperty(node, 'justify', ctx) ?? '') as keyof typeof JUSTIFY] ?? '',
			GAP[String(resolveProperty(node, 'gap', ctx) ?? '')] ?? ''
		]
			.filter(Boolean)
			.join(' ')
	);
</script>

<div class={classes}>
	{#each node.children as child}
		<GxvNode node={child} {row} {rowIndex} />
	{/each}
</div>
