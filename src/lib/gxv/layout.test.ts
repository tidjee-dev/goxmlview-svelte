import { describe, expect, it } from 'vitest';
import { gapClass, gridColsClass, spanClass } from './layout.js';

describe('layout classes', () => {
	it('covers the full spacing scale 0-12', () => {
		for (let n = 0; n <= 12; n++) expect(gapClass(n)).toBe(n === 0 ? 'gap-0' : `gap-${n}`);
	});

	it('covers track counts and spans 1-12', () => {
		for (let n = 1; n <= 12; n++) {
			expect(gridColsClass(n)).toBe(`grid-cols-${n}`);
			expect(spanClass(n)).toBe(`col-span-${n}`);
		}
	});

	it('yields no class for absent, out-of-range, or non-integer values', () => {
		for (const v of [undefined, null, '4', 4.5, -1, 13, true, {}]) {
			expect(gapClass(v)).toBe('');
			expect(gridColsClass(v)).toBe('');
			expect(spanClass(v)).toBe('');
		}
	});
});
