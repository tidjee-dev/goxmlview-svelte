import { describe, expect, it } from 'vitest';
import { ActionDispatcher } from './events.js';

describe('ActionDispatcher', () => {
  it('routes to the registered handler', () => {
    const d = new ActionDispatcher();
    d.on('contacts.save', (action) => `handled:${action}`);
    expect(d.dispatch('contacts.save')).toBe('handled:contacts.save');
  });
  it('throws on unknown actions instead of dropping them', () => {
    expect(() => new ActionDispatcher().dispatch('nope.missing')).toThrow(/unknown action/);
  });
  it('rejects duplicate registration like the Go registry', () => {
    const d = new ActionDispatcher();
    d.on('a.b', () => 1);
    expect(() => d.on('a.b', () => 2)).toThrow(/already registered/);
  });
});
