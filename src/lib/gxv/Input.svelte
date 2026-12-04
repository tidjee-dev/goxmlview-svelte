<script lang="ts">
	import { Input } from '$lib/components/ui/input';
	import { getGxvContext } from '../core/context.js';
	import { isDisabled, readBindingValue, resolveProperty, writeBindingValue } from '../core/resolve.js';
	import type { RuntimeNode } from '../core/types.js';

	const INPUT_TYPES = ['text', 'number', 'email', 'password', 'date'] as const;

	interface Props {
		node: RuntimeNode;
	}

	let { node }: Props = $props();
	const ctx = getGxvContext();

	const binding = $derived(node.bindings['value']);
	const local = $state('');
	// Controlled display: one-way shows the store and never writes back
	// (keystrokes are discarded on the next render); two-way reads and
	// writes `ui.*`/`state.*` only.
	const display = $derived(binding ? String(readBindingValue(binding, ctx) ?? '') : local);
	const placeholder = $derived(String(resolveProperty(node, 'placeholder', ctx) ?? ''));
	const inputType = $derived.by(() => {
		const t = resolveProperty(node, 'input-type', ctx);
		return typeof t === 'string' && (INPUT_TYPES as readonly string[]).includes(t) ? t : 'text';
	});
	const required = $derived(resolveProperty(node, 'required', ctx) === true);
	const disabled = $derived(isDisabled(node, ctx));

	function handleInput(e: Event): void {
		const el = e.currentTarget as HTMLInputElement | null;
		if (!el || binding?.mode !== 'twoWay') return;
		writeBindingValue(binding.ref, el.value, ctx);
	}

	function handleChange(): void {
		// Write-back (above) runs first so action handlers observe fresh state.
		const action = node.events['change']?.action;
		if (action !== undefined) ctx.dispatcher.dispatch(action);
	}
</script>

<Input
	type={inputType}
	value={display}
	{placeholder}
	{required}
	{disabled}
	oninput={handleInput}
	onchange={handleChange}
/>
