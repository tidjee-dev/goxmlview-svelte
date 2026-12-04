import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTranslator } from './i18n.js';
import {
  createLookup,
  isDisabled,
  isTruthyValue,
  isVisible,
  readBindingValue,
  resolveFieldPath,
  resolveProperty,
  writeBindingValue,
  type ResolutionScope
} from './resolve.js';
import type { Binding, PropertyValue, RuntimeNode } from './types.js';

function node(properties: Record<string, PropertyValue>): RuntimeNode {
  return { type: 'text', properties, bindings: {}, events: {}, children: [] };
}

function binding(ref: string, mode: Binding['mode'] = 'oneWay'): Binding {
  return { ref, mode };
}

afterEach(() => {
  vi.restoreAllMocks();
});

function warnSpy(): ReturnType<typeof vi.spyOn> {
  return vi.spyOn(console, 'warn').mockImplementation(() => {});
}

describe('createLookup', () => {
  const scope: ResolutionScope = {
    data: { contact: { name: 'Ada' } },
    ui: { search: 'x' }
  };
  it('reads nested paths per namespace', () => {
    expect(createLookup(scope)(['data', 'contact', 'name'])).toBe('Ada');
    expect(createLookup(scope)(['ui', 'search'])).toBe('x');
  });
  it('reads missing references as undefined (evaluator maps to null)', () => {
    expect(createLookup(scope)(['data', 'missing'])).toBeUndefined();
    expect(createLookup({})(['ui', 'search'])).toBeUndefined();
  });
  it('stops at non-object crossings instead of throwing', () => {
    expect(createLookup(scope)(['data', 'contact', 'name', 'deep'])).toBeUndefined();
  });
  it('rejects unknown namespaces', () => {
    expect(createLookup(scope)(['foo', 'bar'])).toBeUndefined();
  });
});

describe('resolveProperty', () => {
  it('passes literals and enums through by value', () => {
    const n = node({
      a: { kind: 'string', value: 'hi' },
      b: { kind: 'integer', value: 4 },
      c: { kind: 'boolean', value: true },
      d: { kind: 'enum', value: 'vertical' }
    });
    expect(resolveProperty(n, 'a', {})).toBe('hi');
    expect(resolveProperty(n, 'b', {})).toBe(4);
    expect(resolveProperty(n, 'c', {})).toBe(true);
    expect(resolveProperty(n, 'd', {})).toBe('vertical');
  });
  it('resolves translations through the app dictionary with key fallback', () => {
    const n = node({ label: { kind: 'translation', key: 'common.save' } });
    expect(resolveProperty(n, 'label', { translator: createTranslator({ 'common.save': 'Save' }) })).toBe('Save');
    expect(resolveProperty(n, 'label', { translator: createTranslator({}) })).toBe('common.save');
    expect(resolveProperty(n, 'label', {})).toBe('common.save');
  });
  it('evaluates expressions with Go-mirrored semantics', () => {
    const n = node({ visible: { kind: 'expression', source: 'data.count > 0' } });
    expect(resolveProperty(n, 'visible', { data: { count: 2 } })).toBe(true);
    expect(resolveProperty(n, 'visible', { data: { count: 0 } })).toBe(false);
  });
  it('reads missing expression references as null, never throws', () => {
    const n = node({ visible: { kind: 'expression', source: 'data.missing' } });
    expect(resolveProperty(n, 'visible', {})).toBeNull();
  });
  it('passes dataset, field, and action carriers through verbatim', () => {
    const n = node({
      data: { kind: 'dataset', name: 'contacts' },
      field: { kind: 'field', path: 'address.city' },
      action: { kind: 'action', name: 'contacts.save' }
    });
    expect(resolveProperty(n, 'data', {})).toBe('contacts');
    expect(resolveProperty(n, 'field', {})).toBe('address.city');
    expect(resolveProperty(n, 'action', {})).toBe('contacts.save');
  });
  it('returns undefined for absent properties', () => {
    expect(resolveProperty(node({}), 'gap', {})).toBeUndefined();
  });
  it('warns and ignores unknown kinds (forward-compat)', () => {
    const spy = warnSpy();
    const n = node({ gap: { kind: 'future-kind' } as unknown as PropertyValue });
    expect(resolveProperty(n, 'gap', {})).toBeUndefined();
    expect(spy).toHaveBeenCalledOnce();
    expect(spy.mock.calls[0]![0]).toMatch(/unknown kind/);
  });
});

describe('isTruthyValue', () => {
  it('treats exactly false, null, 0, "" as falsy', () => {
    for (const v of [false, null, 0, '']) expect(isTruthyValue(v)).toBe(false);
  });
  it('treats everything else as truthy', () => {
    for (const v of [true, 1, -1, 0.5, 'x', '0', 'false']) expect(isTruthyValue(v)).toBe(true);
  });
});

describe('isVisible', () => {
  it('defaults to visible when the property is absent', () => {
    expect(isVisible(node({}), {})).toBe(true);
  });
  it('evaluates expression visibility by truthiness', () => {
    const n = node({ visible: { kind: 'expression', source: 'state.saving || ui.search != ""' } });
    expect(isVisible(n, { state: { saving: false }, ui: { search: '' } })).toBe(false);
    expect(isVisible(n, { state: { saving: true }, ui: { search: '' } })).toBe(true);
  });
  it('hides on missing references (null is falsy)', () => {
    const n = node({ visible: { kind: 'expression', source: 'data.missing' } });
    expect(isVisible(n, {})).toBe(false);
  });
  it('honours boolean literals (fixture leniency)', () => {
    expect(isVisible(node({ visible: { kind: 'boolean', value: false } }), {})).toBe(false);
    expect(isVisible(node({ visible: { kind: 'boolean', value: true } }), {})).toBe(true);
  });
  it('warns and defaults to visible on anything else', () => {
    const spy = warnSpy();
    expect(isVisible(node({ visible: { kind: 'string', value: 'yes' } }), {})).toBe(true);
    expect(spy).toHaveBeenCalledOnce();
  });
});

describe('isDisabled', () => {
  it('defaults to enabled when the property is absent', () => {
    expect(isDisabled(node({}), {})).toBe(false);
  });
  it('evaluates expression disabled state', () => {
    const n = node({ disabled: { kind: 'expression', source: 'state.saving' } });
    expect(isDisabled(n, { state: { saving: true } })).toBe(true);
    expect(isDisabled(n, { state: { saving: false } })).toBe(false);
  });
  it('warns and defaults to enabled on anything else', () => {
    const spy = warnSpy();
    expect(isDisabled(node({ disabled: { kind: 'string', value: 'x' } }), {})).toBe(false);
    expect(spy).toHaveBeenCalledOnce();
  });
});

describe('readBindingValue', () => {
  it('evaluates one-way expressions for display', () => {
    expect(readBindingValue(binding('data.contact.name'), { data: { contact: { name: 'Ada' } } })).toBe('Ada');
  });
  it('reads two-way refs the same way', () => {
    expect(readBindingValue(binding('ui.search', 'twoWay'), { ui: { search: 'q' } })).toBe('q');
  });
  it('reads missing references as null, never throws', () => {
    expect(readBindingValue(binding('ui.search', 'twoWay'), {})).toBeNull();
  });
});

describe('writeBindingValue', () => {
  it('writes top-level ui.* targets', () => {
    const scope: ResolutionScope = { ui: { search: '' } };
    expect(writeBindingValue('ui.search', 'ada', scope)).toBe(true);
    expect(scope.ui).toEqual({ search: 'ada' });
  });
  it('creates intermediate objects for nested state.* paths', () => {
    const scope: ResolutionScope = { state: {} };
    expect(writeBindingValue('state.form.name', 'Ada', scope)).toBe(true);
    expect(scope.state).toEqual({ form: { name: 'Ada' } });
  });
  it('refuses data.* — business mutations go through actions', () => {
    const spy = warnSpy();
    const scope: ResolutionScope = { data: { contact: { name: 'Ada' } } };
    expect(writeBindingValue('data.contact.name', 'Bob', scope)).toBe(false);
    expect(scope.data).toEqual({ contact: { name: 'Ada' } });
    expect(spy).toHaveBeenCalledOnce();
  });
  it('refuses literals, operators, and other namespaces', () => {
    const spy = warnSpy();
    const scope: ResolutionScope = { ui: {}, state: {} };
    for (const ref of ['"lit"', 'ui.a || ui.b', 'user.name', 'ui.', 'ui']) {
      expect(writeBindingValue(ref, 1, scope)).toBe(false);
    }
    expect(spy).toHaveBeenCalledTimes(5);
    expect(scope).toEqual({ ui: {}, state: {} });
  });
  it('refuses paths crossing non-objects, including arrays', () => {
    const spy = warnSpy();
    expect(writeBindingValue('ui.a.b', 1, { ui: { a: 1 } })).toBe(false);
    expect(writeBindingValue('ui.a.0', 1, { ui: { a: [] } })).toBe(false);
    expect(spy).toHaveBeenCalledTimes(2);
  });
  it('refuses writes when no writable scope is provided', () => {
    const spy = warnSpy();
    expect(writeBindingValue('ui.search', 'x', {})).toBe(false);
    expect(spy).toHaveBeenCalledOnce();
  });
});

describe('resolveFieldPath', () => {
  const row = { name: 'Ada', address: { city: 'Paris' } };
  it('resolves top-level and nested fields', () => {
    expect(resolveFieldPath('name', row)).toBe('Ada');
    expect(resolveFieldPath('address.city', row)).toBe('Paris');
  });
  it('reads missing fields as undefined, never throws', () => {
    expect(resolveFieldPath('missing', row)).toBeUndefined();
    expect(resolveFieldPath('address.zip', row)).toBeUndefined();
    expect(resolveFieldPath('', row)).toBeUndefined();
    expect(resolveFieldPath('name.first', row)).toBeUndefined();
    expect(resolveFieldPath('a.b', null)).toBeUndefined();
  });
});
