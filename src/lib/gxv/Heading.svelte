<script lang="ts">
	import { getGxvContext } from '../core/context.js';
	import { resolveProperty } from '../core/resolve.js';
	import type { RuntimeNode } from '../core/types.js';

	interface Props {
		node: RuntimeNode;
	}

	let { node }: Props = $props();
	const ctx = getGxvContext();

	const TAGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const;
	const tag = $derived.by(() => {
		const level = resolveProperty(node, 'level', ctx);
		if (typeof level === 'number' && Number.isInteger(level) && level >= 1 && level <= 6) {
			return TAGS[level - 1]!;
		}
		return 'h1' as const; // degenerate producer bug only (level is required 1-6 upstream)
	});
	const text = $derived(String(resolveProperty(node, 'text', ctx) ?? ''));
</script>

<svelte:element this={tag}>{text}</svelte:element>
