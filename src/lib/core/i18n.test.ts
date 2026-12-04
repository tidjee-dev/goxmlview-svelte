import { describe, expect, it } from 'vitest';
import { createTranslator } from './i18n.js';

describe('createTranslator', () => {
  const t = createTranslator({ 'common.save': 'Save', 'contacts.title': 'Contacts' });

  it('resolves known keys', () => {
    expect(t('common.save')).toBe('Save');
  });
  it('falls back to the key itself by default', () => {
    expect(t('missing.key')).toBe('missing.key');
  });
  it('supports empty fallback', () => {
    expect(createTranslator({}, { missing: 'empty' })('x')).toBe('');
  });
  it('supports custom fallback', () => {
    expect(createTranslator({}, { missing: (k) => `⟦${k}⟧` })('x')).toBe('⟦x⟧');
  });
});
