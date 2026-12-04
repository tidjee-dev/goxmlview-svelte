import { describe, expect, it } from 'vitest';
import { evaluate, fromObject, type Lookup } from './expression.js';

const empty: Lookup = () => undefined;

function bool(src: string, env: Lookup = empty): boolean {
  const got = evaluate(src, env);
  if (typeof got !== 'boolean') throw new Error(`Evaluate(${src}) = ${JSON.stringify(got)}, want boolean`);
  return got;
}

describe('spec §8.3 conformance table (must match Go exactly)', () => {
  const cases: Array<[string, boolean]> = [
    ['!true', false],
    ['!false', true],
    ['!null', true],
    ['!0', true],
    ['!1', false],
    ['!""', true],
    ['!"x"', false],
    ['!0 && !""', true],
  ];
  for (const [src, want] of cases) {
    it(src, () => {
      expect(bool(src)).toBe(want);
    });
  }

  it('state.saving || !permissions.contacts.edit', () => {
    const env = fromObject({ state: { saving: false }, permissions: { contacts: { edit: true } } });
    expect(bool('state.saving || !permissions.contacts.edit', env)).toBe(false);
  });
});

describe('strictness and totality', () => {
  it('no coercion across kinds', () => {
    expect(bool('1 == "1"')).toBe(false);
    expect(bool('null == null')).toBe(true);
    expect(bool('true == 1')).toBe(false);
  });
  it('mixed-type comparisons are false, never throws', () => {
    expect(bool('1 > "a"')).toBe(false);
    expect(bool('null > 1')).toBe(false);
    expect(bool('1 >= "a"')).toBe(false);
    expect(bool('null <= null')).toBe(false);
  });
  it('missing references read as null', () => {
    expect(bool('data.nope == null', fromObject({ data: {} }))).toBe(true);
    expect(bool('!data.nope', fromObject({ data: {} }))).toBe(true);
    expect(bool('false && data.missing.deep', fromObject({ data: {} }))).toBe(false);
  });
  it('logic operators always yield booleans', () => {
    for (const src of ['1 && "x"', '0 || ""', '1 || 0']) {
      expect(typeof evaluate(src, empty)).toBe('boolean');
    }
  });
  it('references resolve through objects', () => {
    const env = fromObject({ data: { contact: { name: 'Ann' }, contacts: { length: 3 } } });
    expect(evaluate('data.contact.name', env)).toBe('Ann');
    expect(bool('data.contacts.length > 0', env)).toBe(true);
  });
  it('null env lookups do not throw', () => {
    expect(evaluate('data.anything', () => undefined)).toBe(null);
  });
});

describe('grammar errors carry columns', () => {
  const cases: Array<[string, string, number]> = [
    ['foo.bar', 'unknown namespace', 1],
    ['save()', 'function calls', 1],
    ['data.a < data.b < data.c', 'at most one comparison', 17],
    ['data.items[0]', 'unexpected character', 11],
    ['(data.a', 'missing closing parenthesis', 8],
  ];
  for (const [src, msg, column] of cases) {
    it(`${src} → ${msg}`, () => {
      try {
        evaluate(src, empty);
      } catch (e) {
        expect(e).toBeInstanceOf(Error);
        expect((e as Error).message).toContain(msg);
        expect((e as { column?: number }).column).toBe(column);
        return;
      }
      throw new Error(`Evaluate(${src}) should have thrown`);
    });
  }
});

describe('non-associative comparisons', () => {
  it('rejects chained equality', () => {
    expect(() => evaluate('data.a == data.b != data.c', empty)).toThrow(/at most one comparison/);
  });
  it('accepts parenthesized chains', () => {
    expect(bool('(data.a < data.b) && (data.b < data.c)', fromObject({ data: { a: 1, b: 2, c: 3 } }))).toBe(true);
  });
  it('respects || over &&', () => {
    // a=true short-circuits the ||: proves && binds tighter (the wrong
    // parse, (a||b)&&c, would yield false here).
    expect(bool('ui.a || ui.b && state.c', fromObject({ ui: { a: true, b: false }, state: { c: false } }))).toBe(true);
  });
});
