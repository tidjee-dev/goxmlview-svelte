import { describe, expect, it } from 'vitest';
import { collectActions, loadFixture, loggingDispatcher, type FixtureId } from './demo-data.js';

/** The demo dispatcher must route every action its fixture can emit. */
describe.each([['list'], ['form'], ['detail']] as Array<[FixtureId]>)('%s fixture', (id) => {
	it('collects every dispatched action without unknown-action throws', () => {
		const view = loadFixture(id);
		const actions = collectActions(view);
		expect(actions.length).toBeGreaterThan(0);
		const log: string[] = [];
		const dispatcher = loggingDispatcher(view, log);
		for (const action of actions) dispatcher.dispatch(action);
		expect(log).toHaveLength(actions.length);
	});
});
