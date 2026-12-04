import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import GxvView from './GxvView.svelte';
import { ActionDispatcher } from '../core/events.js';
import { createTranslator } from '../core/i18n.js';
import { isRuntimeView, type RuntimeView } from '../core/types.js';
import type { Binding, PropertyValue, RuntimeNode } from '../core/types.js';
import detailJson from '../../../testdata/compiled/detail.json';
import formJson from '../../../testdata/compiled/form.json';
import listJson from '../../../testdata/compiled/list.json';

/**
 * Fixture behavior tests: render the vendored upstream `testdata/compiled`
 * views and assert behavior (rows, bindings, actions, gating) — never
 * byte-identical HTML. Each fixture is envelope-validated first so
 * upstream drift fails loudly instead of mid-test.
 */

const DICT = {
	'contacts.title': 'Contacts',
	'contacts.name': 'Name',
	'contacts.email': 'Email',
	'contacts.search': 'Search…',
	'common.create': 'Create',
	'contacts.editTitle': 'Edit contact',
	'common.cancel': 'Cancel',
	'common.save': 'Save',
	'contacts.detailTitle': 'Contact',
	'common.edit': 'Edit'
};

const CONTACTS = [
	{ name: 'Ada', email: 'ada@example.com' },
	{ name: 'Bob', email: 'bob@example.com' }
];

function asView(json: unknown): RuntimeView {
	expect(isRuntimeView(json)).toBe(true);
	return json as RuntimeView;
}

const listView = asView(listJson);
const formView = asView(formJson);
const detailView = asView(detailJson);

interface SetupOptions {
	data?: Record<string, unknown>;
	ui?: Record<string, unknown>;
	state?: Record<string, unknown>;
	permissions?: unknown;
	datasets?: Record<string, Record<string, unknown>[]>;
	dict?: Record<string, string>;
	actions?: string[];
}

function setup(view: RuntimeView, opts: SetupOptions = {}) {
	const dispatcher = new ActionDispatcher();
	const seen: string[] = [];
	for (const a of opts.actions ?? []) {
		dispatcher.on(a, (action) => {
			seen.push(action);
			return action;
		});
	}
	render(GxvView, {
		props: {
			view,
			data: opts.data ?? {},
			ui: opts.ui ?? {},
			state: opts.state ?? {},
			permissions: opts.permissions,
			datasets: opts.datasets ?? {},
			translator: createTranslator(opts.dict ?? DICT),
			dispatcher
		}
	});
	return { user: userEvent.setup(), seen };
}

afterEach(() => {
	vi.restoreAllMocks();
});

function viewOf(children: RuntimeNode[]): RuntimeView {
	return {
		schemaVersion: '1',
		id: 'test.view',
		type: 'generic',
		root: { type: 'flex', properties: {}, bindings: {}, events: {}, children }
	};
}

function textNode(text: string, extra: Record<string, PropertyValue> = {}): RuntimeNode {
	return {
		type: 'text',
		properties: { text: { kind: 'string', value: text }, ...extra },
		bindings: {},
		events: {},
		children: []
	};
}

function inputNode(ref: string, mode: Binding['mode'] = 'twoWay'): RuntimeNode {
	return {
		type: 'input',
		properties: { 'input-type': { kind: 'enum', value: 'text' } },
		bindings: { value: { ref, mode } },
		events: {},
		children: []
	};
}

function textareaNode(ref: string, mode: Binding['mode'] = 'twoWay'): RuntimeNode {
	return {
		type: 'textarea',
		properties: {},
		bindings: { value: { ref, mode } },
		events: {},
		children: []
	};
}

function optionNode(value: string, label: string): RuntimeNode {
	return {
		type: 'option',
		properties: { value: { kind: 'string', value }, label: { kind: 'string', value: label } },
		bindings: {},
		events: {},
		children: []
	};
}

function selectNode(ref: string, action: string, options: Array<[string, string]>): RuntimeNode {
	return {
		type: 'select',
		properties: { required: { kind: 'boolean', value: false } },
		bindings: { value: { ref, mode: 'twoWay' } },
		events: { change: { action } },
		children: options.map(([value, label]) => optionNode(value, label))
	};
}

function checkboxNode(ref: string, label: string, action: string): RuntimeNode {
	return {
		type: 'checkbox',
		properties: { label: { kind: 'string', value: label } },
		bindings: { checked: { ref, mode: 'twoWay' } },
		events: { change: { action } },
		children: []
	};
}

describe('contacts.list', () => {
	it('renders translated heading, headers, and dataset rows', () => {
		setup(listView, { datasets: { contacts: CONTACTS } });
		expect(screen.getByRole('heading', { name: 'Contacts' })).toBeInTheDocument();
		expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
		expect(screen.getByRole('columnheader', { name: 'Email' })).toBeInTheDocument();
		expect(screen.getByRole('cell', { name: 'Ada' })).toBeInTheDocument();
		expect(screen.getByRole('cell', { name: 'bob@example.com' })).toBeInTheDocument();
	});

	it('keeps typed text in the bound search box', async () => {
		const { user } = setup(listView, { datasets: { contacts: CONTACTS } });
		const box = screen.getByPlaceholderText('Search…');
		await user.type(box, 'ada');
		expect(box).toHaveValue('ada');
	});

	it('shares two-way state between components bound to the same ref', async () => {
		const { user } = setup(viewOf([inputNode('ui.shared'), inputNode('ui.shared')]));
		const [first, second] = screen.getAllByRole('textbox');
		await user.type(first!, 'ada');
		// Proves the write landed in the shared store (not just the
		// native input): a sibling bound to the same ref re-renders.
		expect(second).toHaveValue('ada');
	});

	it('dispatches contacts.create from the header button', async () => {
		const { user, seen } = setup(listView, {
			datasets: { contacts: CONTACTS },
			actions: ['contacts.create']
		});
		await user.click(screen.getByRole('button', { name: 'Create' }));
		expect(seen).toEqual(['contacts.create']);
	});

	it('renders headers with an empty row set instead of crashing', () => {
		setup(listView, { datasets: {} });
		expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
		expect(screen.queryByRole('cell')).not.toBeInTheDocument();
	});

	it('falls back to the key itself for missing translations', () => {
		setup(listView, { datasets: { contacts: CONTACTS }, dict: {} });
		expect(screen.getByRole('heading', { name: 'contacts.title' })).toBeInTheDocument();
	});
});

describe('contacts.form', () => {
	it('applies input types and required flags', () => {
		setup(formView, { ui: { name: '', email: '' } });
		expect(screen.getByPlaceholderText('Name')).toBeRequired();
		expect(screen.getByPlaceholderText('Email')).toHaveAttribute('type', 'email');
	});

	it('disables Save while state.saving is true', () => {
		setup(formView, { ui: {}, state: { saving: true } });
		expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
		expect(screen.getByRole('button', { name: 'Cancel' })).not.toBeDisabled();
	});

	it('enables Save while state.saving is false', () => {
		setup(formView, { ui: {}, state: { saving: false } });
		expect(screen.getByRole('button', { name: 'Save' })).not.toBeDisabled();
	});

	it('dispatches cancel and save actions', async () => {
		const { user, seen } = setup(formView, {
			ui: {},
			state: { saving: false },
			actions: ['contacts.cancel', 'contacts.save']
		});
		await user.click(screen.getByRole('button', { name: 'Cancel' }));
		await user.click(screen.getByRole('button', { name: 'Save' }));
		expect(seen).toEqual(['contacts.cancel', 'contacts.save']);
	});
});

describe('contacts.detail', () => {
	const record = { name: 'Ada', email: 'ada@example.com' };
	const fullPermissions = { contacts: { viewEmail: true, edit: true } };

	it('reads fields from the view record and shows the literal text as-is', () => {
		setup(detailView, { data: record, permissions: fullPermissions });
		expect(screen.getByRole('heading', { name: 'Contact' })).toBeInTheDocument();
		expect(screen.getByText('Fallback literal (prototype only)')).toBeInTheDocument();
		expect(screen.getByText('Ada')).toBeInTheDocument();
		expect(screen.getByText('ada@example.com')).toBeInTheDocument();
	});

	it('hides the email field and edit button without permission', () => {
		setup(detailView, {
			data: record,
			permissions: { contacts: { viewEmail: false, edit: false } }
		});
		expect(screen.getByText('Ada')).toBeInTheDocument();
		expect(screen.queryByText('ada@example.com')).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
	});
});

describe('renderer robustness', () => {
	it('warns and skips unknown node types while rendering siblings', () => {
		const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const view = viewOf([
			{
				type: 'carousel',
				properties: {},
				bindings: {},
				events: {},
				children: [
					{
						type: 'heading',
						properties: { level: { kind: 'integer', value: 1 }, text: { kind: 'string', value: 'Hidden' } },
						bindings: {},
						events: {},
						children: []
					}
				]
			},
			{
				type: 'heading',
				properties: { level: { kind: 'integer', value: 1 }, text: { kind: 'string', value: 'Shown' } },
				bindings: {},
				events: {},
				children: []
			}
		]);
		setup(view);
		expect(screen.getByRole('heading', { name: 'Shown' })).toBeInTheDocument();
		expect(screen.queryByText('Hidden')).not.toBeInTheDocument();
		expect(spy).toHaveBeenCalledWith(expect.stringMatching(/unknown type/));
	});

	it('rejects invalid envelopes instead of rendering', () => {
		expect(() => setup({ schemaVersion: '2', id: 'x', type: 'list', root: null } as unknown as RuntimeView)).toThrow(
			/schemaVersion/
		);
	});
});

describe('layout, containers, and remaining inputs', () => {
	it('renders grid tracks, gaps, and spanned items', () => {
		setup(
			viewOf([
				{
					type: 'grid',
					properties: { columns: { kind: 'integer', value: 2 }, gap: { kind: 'integer', value: 4 } },
					bindings: {},
					events: {},
					children: [
						textNode('Wide', { span: { kind: 'integer', value: 2 } }),
						textNode('A'),
						textNode('B')
					]
				}
			])
		);
		expect(screen.getByText('A').closest('.grid')).toHaveClass('grid-cols-2', 'gap-4');
		expect(screen.getByText('Wide').parentElement).toHaveClass('col-span-2');
		// Unspanned children render without wrapper noise.
		expect(screen.getByText('A').parentElement).toHaveClass('grid');
	});

	it('renders titled cards with header and content', () => {
		setup(
			viewOf([
				{
					type: 'card',
					properties: { title: { kind: 'string', value: 'Stats' }, gap: { kind: 'integer', value: 4 } },
					bindings: {},
					events: {},
					children: [textNode('Kid')]
				}
			])
		);
		expect(screen.getByText('Stats')).toBeInTheDocument();
		expect(screen.getByText('Kid')).toBeInTheDocument();
	});

	it('renders untitled cards as children only', () => {
		setup(
			viewOf([
				{ type: 'card', properties: {}, bindings: {}, events: {}, children: [textNode('Kid')] }
			])
		);
		expect(screen.getByText('Kid')).toBeInTheDocument();
	});

	it('renders sections like cards (adapter choice)', () => {
		setup(
			viewOf([
				{
					type: 'section',
					properties: { title: { kind: 'string', value: 'Group' } },
					bindings: {},
					events: {},
					children: [textNode('Kid')]
				}
			])
		);
		expect(screen.getByText('Group')).toBeInTheDocument();
		expect(screen.getByText('Kid')).toBeInTheDocument();
	});

	it('renders dividers as separators', () => {
		setup(viewOf([{ type: 'divider', properties: {}, bindings: {}, events: {}, children: [] }]));
		expect(screen.getByRole('separator')).toBeInTheDocument();
	});

	it('shares two-way state between textareas bound to the same ref', async () => {
		const { user } = setup(viewOf([textareaNode('ui.bio'), textareaNode('ui.bio')]));
		const [first, second] = screen.getAllByRole('textbox');
		await user.type(first!, 'hello');
		expect(second).toHaveValue('hello');
	});

	it('writes select choices back to ui.* and dispatches change', async () => {
		const { user, seen } = setup(
			viewOf([selectNode('ui.pick', 'sel.changed', [['a', 'A'], ['b', 'B']]), inputNode('ui.pick')]),
			{ actions: ['sel.changed'] }
		);
		await user.click(screen.getByRole('combobox'));
		// bits-ui v2 items are role-less divs (no role="option"), so query by label text.
		await user.click(await screen.findByText('B'));
		// The sibling input bound to the same ref proves the store write.
		expect(screen.getByRole('textbox')).toHaveValue('b');
		expect(seen).toEqual(['sel.changed']);
	});

	it('toggles checkbox state and dispatches change', async () => {
		const { user, seen } = setup(viewOf([checkboxNode('ui.agree', 'Agree', 'agree.changed'), inputNode('ui.agree')]), {
			actions: ['agree.changed']
		});
		const box = screen.getByRole('checkbox', { name: 'Agree' });
		await user.click(box);
		expect(screen.getByRole('textbox')).toHaveValue('true');
		await user.click(box);
		expect(screen.getByRole('textbox')).toHaveValue('false');
		expect(seen).toEqual(['agree.changed', 'agree.changed']);
	});
});
