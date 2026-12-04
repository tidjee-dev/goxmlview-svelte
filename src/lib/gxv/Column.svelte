<script lang="ts">
	import * as Table from '$lib/components/ui/table';
	import { getGxvContext } from '../core/context.js';
	import { resolveFieldPath, resolveProperty } from '../core/resolve.js';
	import type { RuntimeNode } from '../core/types.js';

	/**
	 * Data cell. Never rendered standalone — only by `Table`, which
	 * supplies `row`. Header text lives in `Table` (label, else the
	 * field path itself when the compiler left the label absent).
	 */
	interface Props {
		node: RuntimeNode;
		row?: unknown;
		rowIndex?: number;
	}

	let { node, row }: Props = $props();
	const ctx = getGxvContext();

	const value = $derived.by(() => {
		const path = resolveProperty(node, 'field', ctx);
		if (typeof path !== 'string') return '';
		return String(resolveFieldPath(path, row) ?? '');
	});
</script>

<Table.Cell>{value}</Table.Cell>
