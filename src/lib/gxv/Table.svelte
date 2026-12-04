<script lang="ts">
	import * as Table from '$lib/components/ui/table';
	import Column from './Column.svelte';
	import { getGxvContext } from '../core/context.js';
	import { resolveProperty } from '../core/resolve.js';
	import type { RuntimeNode } from '../core/types.js';

	interface Props {
		node: RuntimeNode;
	}

	let { node }: Props = $props();
	const ctx = getGxvContext();

	const datasetName = $derived(resolveProperty(node, 'data', ctx));
	const rows = $derived(
		typeof datasetName === 'string' ? (ctx.datasets[datasetName] ?? []) : []
	);

	function header(col: RuntimeNode): string {
		return String(resolveProperty(col, 'label', ctx) ?? resolveProperty(col, 'field', ctx) ?? '');
	}
</script>

<Table.Root>
	<Table.Header>
		<Table.Row>
			{#each node.children as col}
				<Table.Head>{header(col)}</Table.Head>
			{/each}
		</Table.Row>
	</Table.Header>
	<Table.Body>
		{#each rows as row, i}
			<Table.Row>
				{#each node.children as col}
					<Column node={col} {row} rowIndex={i} />
				{/each}
			</Table.Row>
		{/each}
	</Table.Body>
</Table.Root>
