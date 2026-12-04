import { describe, expect, it } from 'vitest';
import { isRuntimeView, type RuntimeView } from './types.js';

const valid: RuntimeView = {
  schemaVersion: '1',
  id: 'contacts.list',
  type: 'list',
  root: { type: 'flex', properties: {}, bindings: {}, events: {}, children: [] },
};

describe('isRuntimeView', () => {
  it('accepts a minimal valid view', () => {
    expect(isRuntimeView(valid)).toBe(true);
    expect(isRuntimeView(JSON.parse(JSON.stringify(valid)))).toBe(true);
  });
  it('rejects non-objects', () => {
    for (const v of [null, undefined, 42, 'view', []]) {
      expect(isRuntimeView(v)).toBe(false);
    }
  });
  it('rejects wrong schema versions', () => {
    expect(isRuntimeView({ ...valid, schemaVersion: '2' })).toBe(false);
    expect(isRuntimeView({ ...valid, schemaVersion: undefined })).toBe(false);
  });
  it('rejects malformed roots', () => {
    expect(isRuntimeView({ ...valid, root: null })).toBe(false);
    expect(isRuntimeView({ ...valid, root: { ...valid.root, children: {} } })).toBe(false);
  });
});
