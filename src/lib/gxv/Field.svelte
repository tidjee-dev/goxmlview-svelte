<script lang="ts">
	import * as Field from '$lib/components/ui/field';
	import { getGxvContext } from '../core/context.js';
	import { resolveFieldPath, resolveProperty } from '../core/resolve.js';
	import type { RuntimeNode } from '../core/types.js';

	/**
	 * Single-record display (form/detail views). `field` resolves
	 * against the row when nested in one, else against the view's
	 * `data` — the detail record. A `value` expression, when present,
	 * overrides the field read entirely (evaluated in global scope).
	 */
	interface Props {
		node: RuntimeNode;
		row?: unknown;
	}

	let { node, row }: Props = $props();
	const ctx = getGxvContext();

	const label = $derived(String(resolveProperty(node, 'label', ctx) ?? ''));
	const display = $derived.by(() => {
		if ('value' in node.properties) return String(resolveProperty(node, 'value', ctx) ?? '');
		const path = resolveProperty(node, 'field', ctx);
		if (typeof path !== 'string') return '';
		return String(resolveFieldPath(path, row ?? ctx.data) ?? '');
	});
</script>

<Field.Field>
	{#if label}
		<Field.Label>{label}</Field.Label>
	{/if}
	<Field.Content>{display}</Field.Content>
</Field.Field>
