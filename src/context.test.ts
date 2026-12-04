import { describe, expect, it } from 'vitest';
import { getGxvContext, type GxvContext } from './context.js';
import { ActionDispatcher } from './events.js';
import { createTranslator } from './i18n.js';

describe('getGxvContext', () => {
  it('throws outside <GxvView> instead of returning undefined', () => {
    expect(() => getGxvContext()).toThrow(/GxvView|context/i);
  });
});

describe('GxvContext shape', () => {
  it('carries every ambient value the leaves need (compile + runtime guard)', () => {
    const dispatcher = new ActionDispatcher();
    dispatcher.on('contacts.create', () => 'created');
    const ctx: GxvContext = {
      data: { contacts: [] },
      ui: { search: '' },
      state: { saving: false },
      user: { id: 'u1' },
      permissions: { contacts: { edit: true } },
      env: { locale: 'en' },
      datasets: { contacts: [{ name: 'Ada' }] },
      translator: createTranslator({ 'common.save': 'Save' }),
      dispatcher
    };
    expect(ctx.datasets['contacts']).toHaveLength(1);
    expect(ctx.translator('common.save')).toBe('Save');
    expect(ctx.dispatcher.dispatch('contacts.create')).toBe('created');
  });
});
