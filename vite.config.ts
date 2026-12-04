import path from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [svelte(), tailwindcss(), svelteTesting()],
	test: {
		environment: 'jsdom',
		setupFiles: ['./vitest.setup.ts'],
		// svelte-package stages a transformed copy of src/lib here —
		// never test build artifacts.
		exclude: ['**/node_modules/**', '**/dist/**', '**/.svelte-kit/**']
	},
	resolve: {
		alias: {
			$lib: path.resolve('./src/lib')
		}
	}
});
