#!/usr/bin/env node
'use strict';
/**
 * Genera l10n/{en,de,it}.json dal dizionario window.RC_I18N di js/rc-i18n.js.
 * Formato richiesto da Nextcloud (NC >= 26):
 *   { "translations": { "<key>": "<value>", ... }, "pluralForm": "nplurals=2; plural=(n != 1);" }
 *
 * Uso: node bin/genl10n.js
 */
const fs = require('fs');
const path = require('path');

/* Stub minimale per caricare rc-i18n.js in Node (niente DOM). */
function setRO(name, value) {
	try { Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }); } catch (e) { }
}
setRO('navigator', { language: 'en' });
setRO('document', {
	documentElement: { setAttribute: () => { }, getAttribute: () => 'en' },
	querySelector: () => null,
	querySelectorAll: () => [],
	getElementById: () => null,
	addEventListener: () => { },
	createElement: () => ({ setAttribute: () => { }, classList: { add: () => { } } })
});
setRO('localStorage', { getItem: () => null, setItem: () => { }, removeItem: () => { } });
global.window = global;
global.addEventListener = () => { };
setRO('fetch', () => Promise.resolve({ ok: false }));

const ROOT = path.join(__dirname, '..');
require(path.join(ROOT, 'js', 'rc-i18n.js'));

const I = global.window.RC_I18N;
if (!I) { console.error('RC_I18N non trovato in rc-i18n.js'); process.exit(1); }

const PLURAL = {
	en: 'nplurals=2; plural=(n != 1);',
	de: 'nplurals=2; plural=(n != 1);',
	it: 'nplurals=2; plural=(n != 1);'
};

const outDir = path.join(ROOT, 'l10n');
fs.mkdirSync(outDir, { recursive: true });

for (const lang of ['en', 'de', 'it']) {
	const translations = I[lang] || {};
	const keys = Object.keys(translations);
	const doc = { translations, pluralForm: PLURAL[lang] };
	const body = JSON.stringify(doc, null, '\t') + '\n';
	fs.writeFileSync(path.join(outDir, lang + '.json'), body, 'utf8');
	/* verifica round-trip: il formato deve essere quello atteso da NC */
	const back = JSON.parse(fs.readFileSync(path.join(outDir, lang + '.json'), 'utf8'));
	const ok = back && typeof back.translations === 'object' && typeof back.pluralForm === 'string';
	console.log('l10n/' + lang + '.json  ' + keys.length + ' keys  ' + body.length + ' bytes  ' + (ok ? 'OK' : 'FORMAT-FAIL'));
	if (!ok) process.exitCode = 1;
}

/* coerenza dei set di chiavi fra le 3 lingue */
const en = Object.keys(I.en || {});
const de = new Set(Object.keys(I.de || {}));
const it = new Set(Object.keys(I.it || {}));
const mismatch = en.filter(k => !de.has(k) || !it.has(k));
console.log(mismatch.length ? 'MISMATCH: ' + mismatch.join(', ') : 'OK: stessa chiave in tutte le 3 lingue');
const blanks = en.filter(k => !I.en[k] || !I.de[k] || !I.it[k]);
console.log(blanks.length ? 'VUOTI: ' + blanks.join(', ') : 'OK: nessun valore vuoto');
