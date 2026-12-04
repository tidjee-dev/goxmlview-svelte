<script lang="ts">
	import * as Select from '$lib/components/ui/select';
	import Option from './Option.svelte';
	import { getGxvContext } from '../core/context.js';
	import { isDisabled, readBindingValue, resolveProperty, writeBindingValue } from '../core/resolve.js';
	import type { RuntimeNode } from '../core/types.js';

	/**
	 * Custom (non-native) dropdown — the full-fidelity choice. Controlled:
	 * `value` renders the store, `onValueChange` writes back (two-way)
	 * and then dispatches `change`, so action handlers observe fresh
	 * state. `required` maps to `aria-required` on the trigger (bits-ui
	 * exposes no native required slot on the custom root).
	 */
	interface Props {
		node: RuntimeNode;
	}

	let { node }: Props = $props();
	const ctx = getGxvContext();

	const binding = $derived(node.bindings['value']);
	const display = $derived(binding ? String(readBindingValue(binding, ctx) ?? '') : '');
	const disabled = $derived(isDisabled(node, ctx));
	const required = $derived(resolveProperty(node, 'required', ctx) === true);

	function handleValueChange(value: string): void {
		if (binding?.mode === 'twoWay') writeBindingValue(binding.ref, value, ctx);
		const action = node.events['change']?.action;
		if (action !== undefined) ctx.dispatcher.dispatch(action);
	}
</script>

<!-- bits-ui requires an explicit selection type; GXV selects are single. -->
<Select.Root type="single" value={display} {disabled} onValueChange={handleValueChange}>
	<Select.Trigger aria-required={required || undefined}>
		<Select.Value />
	</Select.Trigger>
	<Select.Content>
		<Select.Group>
			{#each node.children as opt}
				<Option node={opt} />
			{/each}
		</Select.Group>
	</Select.Content>
</Select.Root>
