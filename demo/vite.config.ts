import path from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// Preview app only (never published — `files` covers `dist` alone).
// Imports the library *source* so iteration needs no build; `$lib`
// mirrors the mapping consumers configure for themselves.
export default defineConfig({
	plugins: [svelte(), tailwindcss()],
	resolve: {
		alias: {
			$lib: path.resolve(import.meta.dirname, '../src/lib')
		}
	}
});
