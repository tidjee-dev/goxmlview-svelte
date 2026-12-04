/**
 * Translation resolution (§13). Keys from `{"kind":"translation"}`
 * properties resolve at render time through the application's
 * dictionary — switching languages never recompiles or refetches the
 * definition. v1 keys are opaque strings (no pluralization,
 * interpolation, or formatting rules).
 */

export type Translator = (key: string) => string;

export interface TranslatorOptions {
  /**
   * Fallback for missing keys. Defaults to returning the key itself:
   * visible in the UI (therefore debuggable) instead of blank.
   */
  missing?: 'key' | 'empty' | ((key: string) => string);
}

/** Build a Translator over a plain key→text dictionary. */
export function createTranslator(dict: Record<string, string>, opts: TranslatorOptions = {}): Translator {
  const missing = opts.missing ?? 'key';
  return (key: string): string => {
    const hit = dict[key];
    if (hit !== undefined) return hit;
    if (typeof missing === 'function') return missing(key);
    return missing === 'empty' ? '' : key;
  };
}
