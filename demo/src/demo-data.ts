import { ActionDispatcher } from '../../src/lib/core/events.js';
import { createTranslator, type Translator } from '../../src/lib/core/i18n.js';
import { isRuntimeView, type RuntimeNode, type RuntimeView } from '../../src/lib/core/types.js';
import detailJson from '../../testdata/compiled/detail.json';
import formJson from '../../testdata/compiled/form.json';
import listJson from '../../testdata/compiled/list.json';

/** Demo-owned data for the preview app (never published). */

export type FixtureId = 'list' | 'form' | 'detail';
export type Locale = 'en' | 'fr';

const FIXTURES: Record<FixtureId, unknown> = {
	list: listJson,
	form: formJson,
	detail: detailJson
};

/** Load a vendored fixture; loudly reject drift instead of rendering garbage. */
export function loadFixture(id: FixtureId): RuntimeView {
	const json = FIXTURES[id];
	if (!isRuntimeView(json)) throw new Error(`fixture ${id} failed validation`);
	return json;
}

const EN: Record<string, string> = {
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

const FR: Record<string, string> = {
	'contacts.title': 'Contacts',
	'contacts.name': 'Nom',
	'contacts.email': 'E-mail',
	'contacts.search': 'Rechercher…',
	'common.create': 'Créer',
	'contacts.editTitle': 'Modifier le contact',
	'common.cancel': 'Annuler',
	'common.save': 'Enregistrer',
	'contacts.detailTitle': 'Contact',
	'common.edit': 'Modifier'
};

export const DICTS: Record<Locale, Record<string, string>> = { en: EN, fr: FR };

export function translatorFor(locale: Locale): Translator {
	return createTranslator(DICTS[locale]);
}

export const DATASETS: Record<string, Record<string, unknown>[]> = {
	contacts: [
		{ name: 'Ada Lovelace', email: 'ada@example.com' },
		{ name: 'Grace Hopper', email: 'grace@example.com' }
	]
};

export const DETAIL_RECORD: Record<string, unknown> = {
	name: 'Ada Lovelace',
	email: 'ada@example.com'
};

export const DETAIL_PERMISSIONS: unknown = { contacts: { viewEmail: true, edit: true } };

export function initialUiFor(id: FixtureId): Record<string, unknown> {
	switch (id) {
		case 'list':
			return { search: '' };
		case 'form':
			return { name: '', email: '' };
		case 'detail':
			return {};
	}
}

export function initialStateFor(id: FixtureId): Record<string, unknown> {
	switch (id) {
		case 'form':
			return { saving: false };
		default:
			return {};
	}
}

/** Every action a view can dispatch (walked from the compiled events). */
export function collectActions(view: RuntimeView): string[] {
	const out = new Set<string>();
	const walk = (node: RuntimeNode): void => {
		for (const event of Object.values(node.events)) out.add(event.action);
		for (const child of node.children) walk(child);
	};
	walk(view.root);
	return [...out];
}

/** Demo transport: record every dispatch into `log` (in place). */
export function loggingDispatcher(view: RuntimeView, log: string[]): ActionDispatcher {
	const dispatcher = new ActionDispatcher();
	for (const action of collectActions(view)) {
		dispatcher.on(action, (name) => {
			log.push(`${new Date().toLocaleTimeString()} ${name}`);
			return name;
		});
	}
	return dispatcher;
}
