<script lang="ts" module>
	const warnedTypes = new Set<string>();
	/** Forward-compat fallback: unknown node types warn (once per type) and render nothing. */
	function warnUnknown(type: string): null {
		if (!warnedTypes.has(type)) {
			warnedTypes.add(type);
			console.warn(`[goxmlview-svelte] ignoring node of unknown type ${JSON.stringify(type)}`);
		}
		return null;
	}
</script>

<script lang="ts">
	import Button from './Button.svelte';
	import Card from './Card.svelte';
	import Checkbox from './Checkbox.svelte';
	import Column from './Column.svelte';
	import Divider from './Divider.svelte';
	import Field from './Field.svelte';
	import Flex from './Flex.svelte';
	import Grid from './Grid.svelte';
	import Heading from './Heading.svelte';
	import Input from './Input.svelte';
	import Section from './Section.svelte';
	import Select from './Select.svelte';
	import Table from './Table.svelte';
	import Text from './Text.svelte';
	import Textarea from './Textarea.svelte';
	import { getGxvContext } from '../core/context.js';
	import { isVisible } from '../core/resolve.js';
	import type { RuntimeNode } from '../core/types.js';

	/**
	 * Recursive view renderer: `node -> component`. Owns the `visible`
	 * gate so no leaf can implement it slightly differently.
	 *
	 * Covers all 16 runtime types. Unknown types warn (once per type)
	 * and render nothing — the forward-compat fallback.
	 *
	 * NOTE: leaves import this module back (Flex renders children via
	 * GxvNode). The cycle is safe because every use is deferred to
	 * render time — nothing runs at module evaluation.
	 */
	interface Props {
		node: RuntimeNode;
		row?: unknown;
		rowIndex?: number;
	}

	let { node, row, rowIndex }: Props = $props();
	const ctx = getGxvContext();
	const visible = $derived(isVisible(node, ctx));
</script>

{#if visible}
	{#if node.type === 'flex'}
		<Flex {node} {row} {rowIndex} />
	{:else if node.type === 'heading'}
		<Heading {node} />
	{:else if node.type === 'text'}
		<Text {node} />
	{:else if node.type === 'button'}
		<Button {node} />
	{:else if node.type === 'input'}
		<Input {node} />
	{:else if node.type === 'textarea'}
		<Textarea {node} />
	{:else if node.type === 'select'}
		<Select {node} />
	{:else if node.type === 'checkbox'}
		<Checkbox {node} />
	{:else if node.type === 'grid'}
		<Grid {node} {row} {rowIndex} />
	{:else if node.type === 'card'}
		<Card {node} {row} {rowIndex} />
	{:else if node.type === 'section'}
		<Section {node} {row} {rowIndex} />
	{:else if node.type === 'divider'}
		<Divider />
	{:else if node.type === 'table'}
		<Table {node} />
	{:else if node.type === 'column'}
		<Column {node} {row} {rowIndex} />
	{:else if node.type === 'field'}
		<Field {node} {row} />
	{:else}
		{@const _ = warnUnknown(node.type)}
	{/if}
{/if}
