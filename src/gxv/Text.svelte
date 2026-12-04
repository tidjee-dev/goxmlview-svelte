<script lang="ts">
	import { getGxvContext } from '../context.js';
	import { resolveProperty } from '../resolve.js';
	import type { RuntimeNode } from '../types.js';

	interface Props {
		node: RuntimeNode;
	}

	let { node }: Props = $props();
	const ctx = getGxvContext();
	const text = $derived(String(resolveProperty(node, 'text', ctx) ?? ''));
</script>

<p>{text}</p>
