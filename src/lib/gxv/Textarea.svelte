<script lang="ts">
	import { Textarea } from '$lib/components/ui/textarea';
	import { getGxvContext } from '../core/context.js';
	import { isDisabled, readBindingValue, resolveProperty, writeBindingValue } from '../core/resolve.js';
	import type { RuntimeNode } from '../core/types.js';

	/**
	 * Same binding contract as `Input` (one-way displays, two-way reads
	 * and writes `ui.*`/`state.*`), minus `input-type`.
	 */
	interface Props {
		node: RuntimeNode;
	}

	let { node }: Props = $props();
	const ctx = getGxvContext();

	const binding = $derived(node.bindings['value']);
	const local = $state('');
	const display = $derived(binding ? String(readBindingValue(binding, ctx) ?? '') : local);
	const placeholder = $derived(String(resolveProperty(node, 'placeholder', ctx) ?? ''));
	const required = $derived(resolveProperty(node, 'required', ctx) === true);
	const disabled = $derived(isDisabled(node, ctx));

	function handleInput(e: Event): void {
		const el = e.currentTarget as HTMLTextAreaElement | null;
		if (!el || binding?.mode !== 'twoWay') return;
		writeBindingValue(binding.ref, el.value, ctx);
	}

	function handleChange(): void {
		const action = node.events['change']?.action;
		if (action !== undefined) ctx.dispatcher.dispatch(action);
	}
</script>

<Textarea
	value={display}
	{placeholder}
	{required}
	{disabled}
	oninput={handleInput}
	onchange={handleChange}
/>
