<script lang="ts">
	import * as Select from '$lib/components/ui/select';
	import { getGxvContext } from '../core/context.js';
	import { isDisabled, readBindingValue, resolveProperty, writeBindingValue } from '../core/resolve.js';
	import type { RuntimeNode } from '../core/types.js';

	/** One option. Never rendered standalone — only via `Select`, inside a `Select.Group`. */
	interface Props {
		node: RuntimeNode;
	}

	let { node }: Props = $props();
	const ctx = getGxvContext();

	const value = $derived(String(resolveProperty(node, 'value', ctx) ?? ''));
	const label = $derived(String(resolveProperty(node, 'label', ctx) ?? value));
</script>

<Select.Item {value} {label}>{label}</Select.Item>
