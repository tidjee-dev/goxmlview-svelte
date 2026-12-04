<script lang="ts">
	import { Checkbox } from '$lib/components/ui/checkbox';
	import * as Field from '$lib/components/ui/field';
	import { getGxvContext } from '../core/context.js';
	import { isDisabled, isTruthyValue, readBindingValue, resolveProperty, writeBindingValue } from '../core/resolve.js';
	import type { RuntimeNode } from '../core/types.js';

	/**
	 * Custom (non-native) checkbox — the full-fidelity choice. Display
	 * coerces the bound value by contract truthiness; user toggles write
	 * booleans back (two-way) and then dispatch `change`. Unbound boxes
	 * keep local toggle state so they behave like ordinary checkboxes.
	 */
	interface Props {
		node: RuntimeNode;
	}

	let { node }: Props = $props();
	const ctx = getGxvContext();

	const binding = $derived(node.bindings['checked']);
	let local = $state(false);
	const checked = $derived(binding ? isTruthyValue(readBindingValue(binding, ctx)) : local);
	const label = $derived(String(resolveProperty(node, 'label', ctx) ?? ''));
	const disabled = $derived(isDisabled(node, ctx));
	const uid = $props.id();

	function handleCheckedChange(next: boolean | 'indeterminate'): void {
		const value = next === true;
		if (binding?.mode === 'twoWay') writeBindingValue(binding.ref, value, ctx);
		else if (!binding) local = value;
		const action = node.events['change']?.action;
		if (action !== undefined) ctx.dispatcher.dispatch(action);
	}
</script>

<Field.Field orientation="horizontal">
	<Checkbox id={uid} {checked} {disabled} onCheckedChange={handleCheckedChange} />
	{#if label}
		<Field.Label for={uid}>{label}</Field.Label>
	{/if}
</Field.Field>
