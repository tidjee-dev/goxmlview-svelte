<script lang="ts">
	import { getGxvContext } from '../core/context.js';
	import { resolveProperty } from '../core/resolve.js';
	import type { RuntimeNode } from '../core/types.js';

	interface Props {
		node: RuntimeNode;
	}

	let { node }: Props = $props();
	const ctx = getGxvContext();
	const text = $derived(String(resolveProperty(node, 'text', ctx) ?? ''));
</script>

<p>{text}</p>
