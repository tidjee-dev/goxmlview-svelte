<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { getGxvContext } from '../context.js';
	import { isDisabled, resolveProperty } from '../resolve.js';
	import type { RuntimeNode } from '../types.js';

	/** GXV variant -> shadcn variant. Fallback is "secondary": the spec default the compiler materializes. */
	const VARIANT = { primary: 'default', secondary: 'secondary', danger: 'destructive', ghost: 'ghost' } as const;

	interface Props {
		node: RuntimeNode;
	}

	let { node }: Props = $props();
	const ctx = getGxvContext();

	const label = $derived(String(resolveProperty(node, 'label', ctx) ?? ''));
	const variant = $derived(
		VARIANT[String(resolveProperty(node, 'variant', ctx) ?? '') as keyof typeof VARIANT] ?? 'secondary'
	);
	const disabled = $derived(isDisabled(node, ctx));

	function handleClick(): void {
		const action = node.events['click']?.action;
		if (action === undefined) {
			console.warn('[goxmlview-svelte] button has no click action; ignoring click');
			return;
		}
		ctx.dispatcher.dispatch(action);
	}
</script>

<Button {variant} {disabled} onclick={handleClick}>{label}</Button>
