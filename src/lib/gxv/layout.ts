/**
 * Static Tailwind class maps for layout leaves (Phase 6.2).
 *
 * Class names must appear as complete string literals in source — the
 * Tailwind scanner cannot see dynamically constructed names like
 * `gap-${n}`. Unknown/absent values yield `''` (no class): the Go
 * compiler materializes every default, so a miss is a producer bug
 * and must degrade visibly, never silently restyle.
 */

const GAP_CLASSES: Record<string, string> = {
	'0': 'gap-0',
	'1': 'gap-1',
	'2': 'gap-2',
	'3': 'gap-3',
	'4': 'gap-4',
	'5': 'gap-5',
	'6': 'gap-6',
	'7': 'gap-7',
	'8': 'gap-8',
	'9': 'gap-9',
	'10': 'gap-10',
	'11': 'gap-11',
	'12': 'gap-12'
};

const GRID_COLS_CLASSES: Record<string, string> = {
	'1': 'grid-cols-1',
	'2': 'grid-cols-2',
	'3': 'grid-cols-3',
	'4': 'grid-cols-4',
	'5': 'grid-cols-5',
	'6': 'grid-cols-6',
	'7': 'grid-cols-7',
	'8': 'grid-cols-8',
	'9': 'grid-cols-9',
	'10': 'grid-cols-10',
	'11': 'grid-cols-11',
	'12': 'grid-cols-12'
};

const SPAN_CLASSES: Record<string, string> = {
	'1': 'col-span-1',
	'2': 'col-span-2',
	'3': 'col-span-3',
	'4': 'col-span-4',
	'5': 'col-span-5',
	'6': 'col-span-6',
	'7': 'col-span-7',
	'8': 'col-span-8',
	'9': 'col-span-9',
	'10': 'col-span-10',
	'11': 'col-span-11',
	'12': 'col-span-12'
};

/** Spacing-scale step 0-12 → class, else `''`. */
export function gapClass(gap: unknown): string {
	return typeof gap === 'number' && Number.isInteger(gap) ? (GAP_CLASSES[String(gap)] ?? '') : '';
}

/** Track count 1-12 → class, else `''`. */
export function gridColsClass(columns: unknown): string {
	return typeof columns === 'number' && Number.isInteger(columns)
		? (GRID_COLS_CLASSES[String(columns)] ?? '')
		: '';
}

/** Grid-item hint 1-12 → class, else `''` (absent = single track). */
export function spanClass(span: unknown): string {
	return typeof span === 'number' && Number.isInteger(span) ? (SPAN_CLASSES[String(span)] ?? '') : '';
}
