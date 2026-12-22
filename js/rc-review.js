/*!
 * Recall — review session.
 * Routes: #/review/:deckId (session) and #/review/:deckId/done (summary).
 * Exposes window.RC.mountReview(container, {deckId, cram}) and RC.reviewMount.
 * Standalone-safe: every RC dependency has a local fallback.
 */
(function () {
	'use strict';

	var root = window;
	var doc = document;

	function normalizeBase(value) {
		var out = String(value || '/apps/recall/');
		if (out.charAt(out.length - 1) !== '/') { out += '/'; }
		return out;
	}

	function detectBase() {
		try {
			if (root.RC_CONFIG && root.RC_CONFIG.apiBase) { return normalizeBase(root.RC_CONFIG.apiBase); }
		} catch (e) { /* ignore */ }
		try {
			var host = doc.getElementById('rc-root');
			if (host && host.dataset && host.dataset.apiBase) { return normalizeBase(host.dataset.apiBase); }
		} catch (e) { /* ignore */ }
		return '/apps/recall/';
	}

	var BASE = detectBase();
	var RC = root.RC = root.RC || {};

	/* ------------------------------------------------------------------ */
	/* Shell helpers (guarded)                                            */
	/* ------------------------------------------------------------------ */

	function conf() {
		var c = (RC.config && typeof RC.config === 'object') ? RC.config : null;
		if (c) { return c; }
		return (root.RC_CONFIG && typeof root.RC_CONFIG === 'object') ? root.RC_CONFIG : {};
	}

	function lang() {
		var raw = String(conf().lang || doc.documentElement.getAttribute('lang') || 'en');
		return raw.replace(/_/g, '-') || 'en';
	}

	function esc(value) {
		var s = String(value === null || value === undefined ? '' : value);
		if (typeof RC.esc === 'function' && RC.esc !== esc) {
			try { return String(RC.esc(s)); } catch (e) { /* fall through */ }
		}
		return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
	}

	function interpolate(text, vars) {
		if (!vars) { return text; }
		return String(text).replace(/\{(\w+)\}/g, function (m, key) {
			return vars[key] === undefined ? m : String(vars[key]);
		});
	}

	function t(key, fallback, vars) {
		var value = null;
		if (typeof RC.t === 'function') {
			try { value = RC.t(key, vars); } catch (e) { value = null; }
		}
		if (value === null || value === undefined || value === '' || value === key) {
			value = fallback !== undefined ? fallback : key;
		}
		return interpolate(String(value), vars);
	}

	function number(n, options) {
		try { return new Intl.NumberFormat(lang(), options || {}).format(n); }
		catch (e) { return String(n); }
	}

	function percent(ratio) {
		try {
			return new Intl.NumberFormat(lang(), { style: 'percent', maximumFractionDigits: 0 }).format(ratio || 0);
		} catch (e) { return Math.round((ratio || 0) * 100) + '%'; }
	}

	function unit(n, name, display) {
		try {
			return new Intl.NumberFormat(lang(), {
				style: 'unit', unit: name, unitDisplay: display || 'long', maximumFractionDigits: 0
			}).format(n);
		} catch (e) { return number(n) + ' ' + name; }
	}

	/** "10 min", "2 days", "4 months" — used on the rating buttons. */
	function intervalShort(seconds) {
		var s = Math.max(0, Math.round(Number(seconds) || 0));
		if (s < 45) { return t('review.now', 'now'); }
		if (s < 3600) { return unit(Math.round(s / 60), 'minute', 'narrow'); }
		if (s < 86400) { return unit(Math.round(s / 3600), 'hour', 'narrow'); }
		var days = s / 86400;
		if (days < 30) { return unit(Math.max(1, Math.round(days)), 'day', 'long'); }
		if (days < 365) { return unit(Math.max(1, Math.round(days / 30)), 'month', 'long'); }
		return unit(Math.max(1, Math.round(days / 365)), 'year', 'long');
	}

	/** "in 2 days" — screen-reader label for the rating buttons. */
	function intervalPhrase(seconds) {
		var s = Math.max(0, Math.round(Number(seconds) || 0));
		var n = s, unitName = 'second';
		if (s < 45) { n = 0; unitName = 'second'; }
		else if (s < 3600) { n = Math.round(s / 60); unitName = 'minute'; }
		else if (s < 86400) { n = Math.round(s / 3600); unitName = 'hour'; }
		else if (s < 2592000) { n = Math.round(s / 86400); unitName = 'day'; }
		else if (s < 31536000) { n = Math.round(s / 2592000); unitName = 'month'; }
		else { n = Math.round(s / 31536000); unitName = 'year'; }
		try {
			return new Intl.RelativeTimeFormat(lang(), { numeric: 'auto' }).format(n, unitName);
		} catch (e) { return intervalShort(s); }
	}

	function duration(ms) {
		var total = Math.max(0, Math.round((Number(ms) || 0) / 1000));
		var m = Math.floor(total / 60);
		var s = total % 60;
		if (m === 0) { return unit(s, 'second', 'long'); }
		return t('review.duration', '{m} min {s} s', { m: number(m), s: number(s) });
	}

	function markdown(value) {
		var s = esc(String(value === null || value === undefined ? '' : value));
		s = s.replace(/\{\{c\d+::([^}]*)\}\}/g, '<mark class="rc-cloze">$1</mark>');
		s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
		s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
		s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
		return s.replace(/\r?\n/g, '<br>');
	}

	function plain(value) {
		return String(value === null || value === undefined ? '' : value)
			.replace(/\{\{c\d+::([^}]*)\}\}/g, '$1')
			.replace(/[*`_#]/g, '')
			.replace(/\s+/g, ' ')
			.trim();
	}

	function mediaHtml(media, alt) {
		var list = Array.isArray(media) ? media : (media ? [media] : []);
		var out = '';
		for (var i = 0; i < list.length; i++) {
			var item = list[i];
			var src = typeof item === 'string' ? item : (item && (item.url || item.src || item.path));
			if (!src) { continue; }
			src = String(src);
			if (!/^(https?:\/\/|\/|\.\/)/i.test(src)) { continue; }
			out += '<img class="rc-card-img" src="' + esc(src) + '" alt="' + esc(alt || '') +
				'" loading="lazy" decoding="async">';
		}
		return out;
	}

	function csrf() {
		try {
			var c = conf();
			if (c.requestToken) { return String(c.requestToken); }
		} catch (e) { /* ignore */ }
		try {
			if (root.OC && root.OC.requestToken) { return String(root.OC.requestToken); }
		} catch (e) { /* ignore */ }
		try {
			var meta = doc.querySelector('meta[name="requesttoken"]');
			if (meta && meta.content) { return meta.content; }
		} catch (e) { /* ignore */ }
		return '';
	}

	function http(method, path, body, options) {
		options = options || {};
		var url = /^https?:\/\//i.test(path) ? path : BASE + String(path || '').replace(/^\/+/, '');
		var init = {
			method: method || 'GET',
			credentials: 'same-origin',
			headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
		};
		var token = csrf();
		if (token) { init.headers.requesttoken = token; }
		if (typeof FormData !== 'undefined' && body instanceof FormData) {
			init.body = body; /* the browser sets the multipart boundary */
		} else if (body !== undefined && body !== null) {
			init.headers['Content-Type'] = 'application/json';
			init.body = JSON.stringify(body);
		}
		if (options.signal) { init.signal = options.signal; }
		return root.fetch(url, init).then(function (res) {
			var type = (res.headers && res.headers.get('content-type')) || '';
			var parsed = type.indexOf('application/json') >= 0
				? res.json().catch(function () { return null; })
				: res.text().then(function (text) {
					try { return JSON.parse(text); } catch (e) { return text; }
				});
			return parsed.then(function (data) {
				if (!res.ok) {
					var error = new Error((data && (data.message || data.error)) || ('HTTP ' + res.status));
					error.status = res.status;
					error.data = data;
					throw error;
				}
				return data;
			});
		}, function (err) {
			var netErr = new Error('network');
			netErr.status = 0;
			netErr.cause = err;
			throw netErr;
		});
	}

	function go(route) {
		var target = String(route || '').replace(/^#?/, '#');
		if (typeof RC.go === 'function') {
			try { RC.go(target); return; } catch (e) { /* fall through */ }
		}
		root.location.hash = target;
	}

	function toast(message, type) {
		if (typeof RC.toast === 'function') {
			try { RC.toast(message, type); return; } catch (e) { /* fall through */ }
		}
		var host = doc.createElement('div');
		host.className = 'rc-toast rc-toast--' + (type || 'info');
		host.setAttribute('role', 'status');
		host.textContent = message;
		(doc.body || doc.documentElement).appendChild(host);
		root.setTimeout(function () {
			host.classList.add('is-out');
			root.setTimeout(function () { if (host.parentNode) { host.parentNode.removeChild(host); } }, 300);
		}, 3200);
	}

	function ensureStyle(file) {
		try {
			if (!doc.head) { return; }
			if (doc.querySelector('link[data-rc-style="' + file + '"]')) { return; }
			var href = '';
			var links = doc.querySelectorAll('link[rel="stylesheet"]');
			for (var i = 0; i < links.length; i++) {
				var raw = links[i].getAttribute('href') || '';
				if (raw.indexOf('/' + file) !== -1) {
					return;
				}
				if (/\/recall\.css(\?|$)/.test(raw)) {
					href = raw.replace(/recall\.css.*$/, file);
					break;
				}
			}
			if (!href) {
				var cfg = conf();
				var cssBase = cfg.cssBase || (RC.config && RC.config.cssBase) || '';
				if (cssBase) { href = String(cssBase).replace(/\/?$/, '/') + file; }
			}
			if (!href) { return; }
			var link = doc.createElement('link');
			link.rel = 'stylesheet';
			link.href = href;
			link.setAttribute('data-rc-style', file);
			doc.head.appendChild(link);
		} catch (e) { /* styling is progressive */ }
	}

	function uuid() {
		try {
			if (root.crypto && typeof root.crypto.randomUUID === 'function') { return root.crypto.randomUUID(); }
		} catch (e) { /* fall through */ }
		var bytes = new Uint8Array(16);
		try {
			if (root.crypto && root.crypto.getRandomValues) { root.crypto.getRandomValues(bytes); }
			else { for (var k = 0; k < 16; k++) { bytes[k] = Math.floor(Math.random() * 256); } }
		} catch (e) {
			for (var j = 0; j < 16; j++) { bytes[j] = Math.floor(Math.random() * 256); }
		}
		bytes[6] = (bytes[6] & 0x0f) | 0x40;
		bytes[8] = (bytes[8] & 0x3f) | 0x80;
		var hex = [];
		for (var i = 0; i < 16; i++) { hex.push((bytes[i] + 256).toString(16).slice(1)); }
		return hex[0] + hex[1] + '-' + hex[2] + '-' + hex[3] + '-' + hex[4] + '-' + hex[5] + hex[6] + hex[7] + hex[8] + hex[9] + hex[10] + hex[11] + hex[12] + hex[13] + hex[14] + hex[15];
	}

	function now() {
		try { return (root.performance && root.performance.now) ? root.performance.now() : Date.now(); }
		catch (e) { return Date.now(); }
	}

	/* ------------------------------------------------------------------ */
	/* IndexedDB offline queue                                            */
	/* ------------------------------------------------------------------ */

	var DB_NAME = 'recall';
	var DB_VERSION = 1;
	var QUEUE_STORE = 'queue';
	var QUEUE_LIMIT = 500;
	var memoryQueue = [];

	function openDb() {
		return new Promise(function (resolve, reject) {
			if (!root.indexedDB) { reject(new Error('idb-unavailable')); return; }
			var request;
			try { request = root.indexedDB.open(DB_NAME, DB_VERSION); }
			catch (e) { reject(e); return; }
			request.onupgradeneeded = function () {
				var db = request.result;
				if (!db.objectStoreNames.contains(QUEUE_STORE)) {
					db.createObjectStore(QUEUE_STORE, { keyPath: 'clientId' });
				}
			};
			request.onsuccess = function () { resolve(request.result); };
			request.onerror = function () { reject(request.error || new Error('idb-error')); };
			request.onblocked = function () { reject(new Error('idb-blocked')); };
		});
	}

	function queueAll() {
		return openDb().then(function (db) {
			return new Promise(function (resolve, reject) {
				var tx = db.transaction(QUEUE_STORE, 'readonly');
				var store = tx.objectStore(QUEUE_STORE);
				var request = store.getAll();
				request.onsuccess = function () { resolve(request.result || []); };
				request.onerror = function () { reject(request.error); };
				tx.oncomplete = function () { db.close(); };
			});
		}).catch(function () { return memoryQueue.slice(); });
	}

	function queuePut(record) {
		return openDb().then(function (db) {
			return new Promise(function (resolve, reject) {
				var tx = db.transaction(QUEUE_STORE, 'readwrite');
				tx.objectStore(QUEUE_STORE).put(record);
				tx.oncomplete = function () { db.close(); resolve(record); };
				tx.onerror = function () { db.close(); reject(tx.error); };
			});
		}).catch(function () {
			var found = false;
			memoryQueue = memoryQueue.map(function (item) {
				if (item.clientId === record.clientId) { found = true; return record; }
				return item;
			});
			if (!found) { memoryQueue.push(record); }
			return record;
		});
	}

	function queueDelete(clientId) {
		return openDb().then(function (db) {
			return new Promise(function (resolve, reject) {
				var tx = db.transaction(QUEUE_STORE, 'readwrite');
				tx.objectStore(QUEUE_STORE).delete(clientId);
				tx.oncomplete = function () { db.close(); resolve(); };
				tx.onerror = function () { db.close(); reject(tx.error); };
			});
		}).catch(function () {
			memoryQueue = memoryQueue.filter(function (item) { return item.clientId !== clientId; });
		});
	}

	function queueCount() {
		return queueAll().then(function (items) { return items.length; }).catch(function () { return 0; });
	}

	/* ------------------------------------------------------------------ */
	/* Shared session state                                               */
	/* ------------------------------------------------------------------ */

	var RATES = [
		{ n: 1, key: 'again', label: 'Again' },
		{ n: 2, key: 'hard', label: 'Hard' },
		{ n: 3, key: 'good', label: 'Good' },
		{ n: 4, key: 'easy', label: 'Easy' }
	];
	var RATE_BY_KEY = { 1: 'again', 2: 'hard', 3: 'good', 4: 'easy' };

	var ICON_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" width="20" height="20"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
	var ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" width="20" height="20"><path d="M9 5v14M15 5v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
	var ICON_DONE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" width="28" height="28"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

	var activeSession = null;
	var syncing = false;

	function stopSession() {
		if (!activeSession) { return; }
		try { activeSession.destroy(); } catch (e) { /* ignore */ }
		activeSession = null;
	}

	function isOfflineError(err) {
		if (!err) { return true; }
		if (err.status === 0 || err.status === undefined || err.status === null) { return true; }
		if (err.name === 'TypeError' || err.name === 'AbortError') { return true; }
		return false;
	}

	function rateLabel(rating) {
		var map = { 1: ['review.rate.again', 'Again'], 2: ['review.rate.hard', 'Hard'], 3: ['review.rate.good', 'Good'], 4: ['review.rate.easy', 'Easy'] };
		var pair = map[rating] || map[3];
		return t(pair[0], pair[1]);
	}

	/* ------------------------------------------------------------------ */
	/* Review session                                                     */
	/* ------------------------------------------------------------------ */

	function deckIdFromHash() {
		var hash = String(root.location.hash || '');
		var match = hash.match(/^#?\/?review\/(\d+)/);
		return match ? parseInt(match[1], 10) : null;
	}

	function isDoneRoute() {
		return /\/review\/[^/]+\/done\/?($|\?)/.test(String(root.location.hash || ''));
	}

	function isCramParam(params) {
		if (params && (params.cram === true || params.cram === 1 || params.cram === '1' || params.cram === 'true')) { return true; }
		var hash = String(root.location.hash || '');
		return /[?&]cram=1/.test(hash);
	}

	/* ------------------------------------------------------------------ */
	/* Extras: read aloud, swipe gestures, type-the-answer                 */
	/* ------------------------------------------------------------------ */

	var XT = {
		'read': ['Read aloud', 'Vorlesen', 'Leggi ad alta voce'],
		'auto': ['Auto-read cards', 'Karten automatisch vorlesen', 'Lettura automatica'],
		'type': ['Type the answer', 'Antwort eintippen', 'Scrivi la risposta'],
		'placeholder': ['Type your answer…', 'Deine Antwort …', 'Scrivi la risposta…'],
		'check': ['Check', 'Prüfen', 'Controlla'],
		'right': ['Correct!', 'Richtig!', 'Giusto!'],
		'close': ['Almost there', 'Fast richtig', 'Quasi!'],
		'wrong': ['Not quite', 'Leider falsch', 'Non proprio'],
		'swipe': ['Swipe: → good · ← again · ↑ easy · ↓ hard', 'Wischen: → gut · ← nochmal · ↑ leicht · ↓ schwer', 'Scorri: → bene · ← ancora · ↑ facile · ↓ difficile']
	};
	function xt(key) {
		var l = String((RC.i18n && RC.i18n.lang && RC.i18n.lang()) || 'en');
		var row = XT[key];
		return row ? (row[l === 'de' ? 1 : l === 'it' ? 2 : 0] || row[0]) : key;
	}
	function lsGet(key) { try { return root.localStorage.getItem(key); } catch (e) { return null; } }
	function lsSet(key, val) { try { root.localStorage.setItem(key, val); } catch (e) { /* ignore */ } }

	function normAnswer(s) {
		s = plain(s).toLowerCase();
		try { s = s.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) { /* ignore */ }
		return s.replace(/ß/g, 'ss').replace(/[^a-z0-9À-￿\s]/g, ' ').replace(/\s+/g, ' ').trim();
	}
	function levenshtein(a, b) {
		var m = a.length, n = b.length, i, j, prev, cur, tmp;
		if (!m) { return n; }
		if (!n) { return m; }
		prev = []; for (j = 0; j <= n; j++) { prev[j] = j; }
		for (i = 1; i <= m; i++) {
			cur = [i];
			for (j = 1; j <= n; j++) {
				cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
			}
			tmp = prev; prev = cur; cur = tmp;
		}
		return prev[n];
	}
	/** 3 = right, 2 = almost (<= 15% edits), 1 = wrong. Accepts alternatives split by ; or / . */
	function gradeTyped(input, expected) {
		var given = normAnswer(input);
		if (!given) { return 1; }
		var alts = String(expected || '').split(/\s*[;\/]\s*|\n/).concat([expected]);
		var best = 1;
		alts.forEach(function (alt) {
			var want = normAnswer(alt);
			if (!want) { return; }
			if (want === given) { best = 3; return; }
			var d = levenshtein(given, want);
			if (d <= Math.max(1, Math.floor(Math.max(given.length, want.length) * 0.15)) && Math.max(given.length, want.length) >= 4) { best = Math.max(best, 2); }
		});
		return best;
	}
	function speechLang(code) {
		var c = String(code || '').toLowerCase().split(/[-_]/)[0];
		var map = { de: 'de-DE', en: 'en-GB', it: 'it-IT', fr: 'fr-FR', es: 'es-ES', la: 'it-IT', pt: 'pt-PT', nl: 'nl-NL', pl: 'pl-PL', tr: 'tr-TR', ru: 'ru-RU' };
		return map[c] || (code ? String(code) : lang());
	}

	function setupExtras(container, S, refs, api) {
		var R = refs.root;
		var stage = R.querySelector('.rc-stage');
		var canSpeak = !!(root.speechSynthesis && root.SpeechSynthesisUtterance);
		var X = { auto: lsGet('rc.rev.auto') === '1', type: lsGet('rc.rev.type') === '1', suggested: 0 };
		var reduce = false;
		try { reduce = root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ignore */ }

		var bar = doc.createElement('div');
		bar.className = 'rc-extras';
		bar.innerHTML =
			(canSpeak ? '<button type="button" class="rc-xbtn" data-x-read title="' + esc(xt('read')) + ' (R)" aria-label="' + esc(xt('read')) + '">🔊</button>' +
				'<button type="button" class="rc-xbtn" data-x-auto aria-pressed="false" title="' + esc(xt('auto')) + '" aria-label="' + esc(xt('auto')) + '">🔁</button>' : '') +
			'<button type="button" class="rc-xbtn" data-x-type aria-pressed="false" title="' + esc(xt('type')) + '" aria-label="' + esc(xt('type')) + '">⌨️</button>';
		stage.parentNode.insertBefore(bar, stage);
		var typeBox = doc.createElement('form');
		typeBox.className = 'rc-typebox';
		typeBox.hidden = true;
		typeBox.innerHTML = '<input class="rc-typebox__in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="' + esc(xt('placeholder')) + '" aria-label="' + esc(xt('type')) + '">' +
			'<button type="submit" class="rc-btn rc-btn--primary">' + esc(xt('check')) + '</button>' +
			'<p class="rc-typebox__verdict" role="status" hidden></p>';
		stage.parentNode.insertBefore(typeBox, refs.ratings);
		var input = typeBox.querySelector('input');
		var verdict = typeBox.querySelector('.rc-typebox__verdict');
		var btnRead = bar.querySelector('[data-x-read]');
		var btnAuto = bar.querySelector('[data-x-auto]');
		var btnType = bar.querySelector('[data-x-type]');

		function sync() {
			if (btnAuto) { btnAuto.setAttribute('aria-pressed', X.auto ? 'true' : 'false'); btnAuto.classList.toggle('is-on', X.auto); }
			btnType.setAttribute('aria-pressed', X.type ? 'true' : 'false');
			btnType.classList.toggle('is-on', X.type);
		}
		function clearSuggest() {
			refs.rateButtons.forEach(function (b) { b.classList.remove('is-suggested'); });
			X.suggested = 0;
		}
		function speak(text) {
			if (!canSpeak || !text) { return; }
			try {
				root.speechSynthesis.cancel();
				var u = new root.SpeechSynthesisUtterance(String(text).slice(0, 600));
				u.lang = speechLang(S.deckLang);
				u.rate = 0.95;
				root.speechSynthesis.speak(u);
			} catch (e) { /* ignore */ }
		}
		function speakCurrent() {
			if (!S.current) { return; }
			speak(plain(S.flipped ? S.current.back : S.current.front));
		}
		function showType() {
			var on = X.type && !!S.current && !S.flipped && !S.finished;
			typeBox.hidden = !on;
			verdict.hidden = true;
			typeBox.classList.remove('is-right', 'is-close', 'is-wrong');
			input.disabled = false;
			if (on) {
				input.value = '';
				try { input.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
			}
		}

		if (btnRead) { btnRead.addEventListener('click', speakCurrent); }
		if (btnAuto) {
			btnAuto.addEventListener('click', function () { X.auto = !X.auto; lsSet('rc.rev.auto', X.auto ? '1' : '0'); sync(); if (X.auto) { speakCurrent(); } });
		}
		btnType.addEventListener('click', function () { X.type = !X.type; lsSet('rc.rev.type', X.type ? '1' : '0'); sync(); showType(); });
		typeBox.addEventListener('submit', function (event) {
			event.preventDefault();
			if (!S.current || S.flipped) { return; }
			var grade = gradeTyped(input.value, S.current.back);
			verdict.textContent = (grade === 3 ? '✅ ' : grade === 2 ? '🟡 ' : '❌ ') + xt(grade === 3 ? 'right' : grade === 2 ? 'close' : 'wrong');
			verdict.hidden = false;
			typeBox.classList.add(grade === 3 ? 'is-right' : grade === 2 ? 'is-close' : 'is-wrong');
			input.disabled = true;
			api.flip(true);
			X.suggested = grade;
			refs.rateButtons.forEach(function (b) { b.classList.toggle('is-suggested', parseInt(b.getAttribute('data-rating'), 10) === grade); });
		});
		function onKey(event) {
			if (S.destroyed || S.paused) { return; }
			var tag = String((event.target || {}).tagName || '').toLowerCase();
			if (tag === 'input' || tag === 'textarea' || tag === 'select') { return; }
			if ((event.key === 'r' || event.key === 'R') && !event.metaKey && !event.ctrlKey && !event.altKey) { event.preventDefault(); speakCurrent(); }
		}
		doc.addEventListener('keydown', onKey);

		/* ---- swipe ---- */
		var card = refs.card;
		var hint = null;
		var drag = null;
		var swallow = false;
		function ensureHint() {
			if (!hint) { hint = doc.createElement('span'); hint.className = 'rc-swipehint'; hint.setAttribute('aria-hidden', 'true'); card.appendChild(hint); }
			return hint;
		}
		function dirOf(dx, dy) {
			if (Math.abs(dx) >= Math.abs(dy)) { return dx > 0 ? 3 : 1; }
			return dy < 0 ? 4 : 2;
		}
		var NAMES = { 1: 'again', 2: 'hard', 3: 'good', 4: 'easy' };
		var EMOJI = { 1: '↺', 2: '☁️', 3: '👍', 4: '🚀' };
		function resetCard() {
			card.style.transform = '';
			card.classList.remove('is-swiping', 'is-swipe-again', 'is-swipe-hard', 'is-swipe-good', 'is-swipe-easy');
			if (hint) { hint.textContent = ''; }
		}
		card.addEventListener('pointerdown', function (e) {
			if (e.pointerType === 'mouse' || !S.flipped || S.sending || S.paused || S.finished) { return; }
			drag = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false };
		});
		card.addEventListener('pointermove', function (e) {
			if (!drag || e.pointerId !== drag.id) { return; }
			var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
			if (!drag.on && Math.hypot(dx, dy) < 12) { return; }
			if (!drag.on) { drag.on = true; try { card.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } card.classList.add('is-swiping'); }
			var r = dirOf(dx, dy);
			if (!reduce) { card.style.transform = 'translate(' + dx * 0.6 + 'px,' + dy * 0.6 + 'px) rotate(' + Math.max(-14, Math.min(14, dx / 12)) + 'deg)'; }
			card.classList.remove('is-swipe-again', 'is-swipe-hard', 'is-swipe-good', 'is-swipe-easy');
			if (Math.hypot(dx, dy) > 40) { card.classList.add('is-swipe-' + NAMES[r]); ensureHint().textContent = EMOJI[r] + ' ' + rateLabel(r); }
		});
		function end(e) {
			if (!drag || (e && e.pointerId !== drag.id)) { return; }
			var d = drag; drag = null;
			if (!d.on) { return; }
			swallow = true;
			root.setTimeout(function () { swallow = false; }, 350);
			var dx = (e ? e.clientX : d.x) - d.x, dy = (e ? e.clientY : d.y) - d.y;
			var far = Math.hypot(dx, dy) > 90 && e && e.type === 'pointerup';
			resetCard();
			if (far && S.flipped && !S.sending) { api.rate(dirOf(dx, dy)); }
		}
		card.addEventListener('pointerup', end);
		card.addEventListener('pointercancel', end);
		card.addEventListener('click', function (e) { if (swallow) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);

		sync();
		showType();
		return {
			onPresent: function () {
				clearSuggest(); resetCard(); showType();
				if (X.auto) { speak(plain(S.current.front)); }
			},
			onFlip: function (next) {
				if (next && X.auto && !X.suggested) { speak(plain(S.current.back)); }
				if (next && 'ontouchstart' in root) { refs.hint.textContent = xt('swipe'); }
				if (!next) { clearSuggest(); }
			},
			destroy: function () {
				doc.removeEventListener('keydown', onKey);
				try { if (canSpeak) { root.speechSynthesis.cancel(); } } catch (e) { /* ignore */ }
			}
		};
	}

	function mountReview(container, params) {
		params = params || {};
		var isAll = String(params.deckId || '') === 'all';
		var deckId = isAll ? 0 : (params.deckId || params.deck || params.id || deckIdFromHash());
		deckId = deckId === null || deckId === undefined ? null : parseInt(deckId, 10);
		if (!container) { return; }

		ensureStyle('recall.css');
		stopSession();

		if (params.done || params.summary || isDoneRoute()) {
			mountSummary(container, deckId, params);
			return;
		}
		if (!isAll && (!deckId || isNaN(deckId))) {
			container.innerHTML = errorMarkup(t('review.error.deck', 'Deck not found.'));
			bindRetry(container, function () { mountReview(container, params); });
			return;
		}

		var S = {
			all: isAll,
			deckId: deckId,
			deckTitle: params.title || (isAll ? ({ de: 'Alle fälligen Karten', it: 'Tutte le carte da ripassare', en: 'All due cards' }[(RC.i18n && RC.i18n.lang && RC.i18n.lang()) || 'de'] || 'All due cards') : ''),
			deckCards: 0,
			cram: isCramParam(params),
			/* from the Memory Garden: one chosen card, or due cards with the most forgotten first */
			focusCard: parseInt(params.card, 10) || 0,
			focus: parseInt(params.card, 10) ? 'card' : params.focus === 'wilted' ? 'wilted' : '',
			cards: [],
			current: null,
			preview: null,
			counts: { due: 0, new: 0, done: 0 },
			flipped: false,
			sending: false,
			paused: false,
			pausedAt: 0,
			finished: false,
			startedAt: Date.now(),
			shownAt: now(),
			queued: 0,
			offline: false,
			pool: [],
			seen: {},
			slowWarned: false,
			destroyed: false,
			lastSummary: null,
			refs: {}
		};

		var refs = S.refs;
		container.innerHTML = reviewShell(S);
		refs.root = container.querySelector('[data-rc-review]');
		refs.title = container.querySelector('[data-title]');
		refs.sub = container.querySelector('[data-sub]');
		refs.cram = container.querySelector('[data-cram]');
		refs.offline = container.querySelector('[data-offline]');
		refs.offlineText = container.querySelector('[data-offline-text]');
		refs.counter = container.querySelector('[data-counter]');
		refs.progressbar = container.querySelector('[data-progressbar]');
		refs.progress = container.querySelector('[data-progress]');
		refs.skeleton = container.querySelector('[data-skeleton]');
		refs.card = container.querySelector('[data-card]');
		refs.front = container.querySelector('[data-front]');
		refs.back = container.querySelector('.rc-card-back [data-back]');
		refs.frontMedia = container.querySelector('[data-front-media]');
		refs.backMedia = container.querySelector('[data-back-media]');
		refs.tags = container.querySelector('[data-tags]');
		refs.hint = container.querySelector('[data-hint]');
		refs.message = container.querySelector('[data-message]');
		refs.ratings = container.querySelector('[data-ratings]');
		refs.rateButtons = [].slice.call(container.querySelectorAll('[data-rating]'));
		refs.live = container.querySelector('[data-live]');
		refs.pause = container.querySelector('[data-pause-dialog]');
		refs.pauseStats = container.querySelector('[data-pause-stats]');
		refs.resume = container.querySelector('[data-resume]');
		refs.end = container.querySelector('[data-end]');
		refs.pauseBtn = container.querySelector('[data-pause]');
		refs.keys = container.querySelector('[data-keys]');

		if (S.deckTitle) { refs.title.textContent = S.deckTitle; }
		refs.cram.hidden = !S.cram;
		if (S.cram) {
			refs.sub.textContent = t('review.cramMode', 'Cram — scheduling paused');
		}

		function live(message) {
			if (!refs.live) { return; }
			refs.live.textContent = '';
			root.setTimeout(function () {
				if (!S.destroyed && refs.live) { refs.live.textContent = message; }
			}, 30);
		}

		function setLoading(on) {
			if (!refs.card) { return; }
			refs.card.classList.toggle('is-loading', !!on);
			if (on && refs.card.hidden) { refs.skeleton.hidden = false; }
		}

		function setOffline(on, count) {
			S.offline = !!on;
			if (typeof count === 'number') { S.queued = count; }
			if (!refs.offline) { return; }
			var queued = S.queued || 0;
			var show = S.offline || queued > 0;
			refs.offline.hidden = !show;
			if (show) {
				refs.offlineText.textContent = queued > 0
					? t('review.offlineQueued', 'Offline · {n} saved', { n: number(queued) })
					: t('review.offline', 'Offline');
			}
		}

		function ratingPreview(rating) {
			if (S.cram || !S.preview) { return null; }
			var key = RATE_BY_KEY[rating];
			var value = S.preview[key];
			if (value === undefined || value === null) { return null; }
			var parsed = Number(value);
			return isFinite(parsed) ? Math.max(0, Math.round(parsed)) : null;
		}

		function setRatingState(enabled) {
			refs.rateButtons.forEach(function (button) {
				button.disabled = !enabled || S.sending;
				button.classList.remove('is-busy');
				var rating = parseInt(button.getAttribute('data-rating'), 10);
				var seconds = ratingPreview(rating);
				var when = button.querySelector('[data-rate-when]');
				if (when) {
					when.textContent = seconds === null
						? (S.cram ? t('review.cramShort', 'cram') : '')
						: intervalShort(seconds);
				}
				button.setAttribute('aria-label', seconds === null
					? rateLabel(rating)
					: t('review.rateAria', '{name}, {when}', { name: rateLabel(rating), when: intervalPhrase(seconds) }));
			});
		}

		function updateProgress() {
			var total;
			var position;
			if (S.cram) {
				total = S.deckCards || (S.cards.length + 1);
				position = Math.min(total, S.cards.length + 1);
			} else {
				total = (S.counts.due || 0) + (S.counts.new || 0) + (S.counts.done || 0);
				position = total > 0 ? Math.min(total, (S.counts.done || 0) + 1) : 0;
			}
			if (S.finished) { position = total; }
			var ratio = total > 0 ? Math.max(0, Math.min(1, position / total)) : 0;
			if (refs.progress) { refs.progress.style.width = (ratio * 100).toFixed(2) + '%'; }
			if (refs.counter) { refs.counter.textContent = position + '/' + total; }
			if (refs.progressbar) {
				refs.progressbar.setAttribute('aria-valuenow', String(position));
				refs.progressbar.setAttribute('aria-valuemax', String(total));
			}
		}

		function updateSub() {
			if (S.cram) {
				refs.sub.textContent = t('review.cramMode', 'Cram — scheduling paused');
				return;
			}
			refs.sub.textContent = t('review.sub', '{due} due · {new} new', {
				due: number(S.counts.due || 0),
				new: number(S.counts.new || 0)
			});
		}

		function updateTitle() {
			if (S.deckTitle) { refs.title.textContent = S.deckTitle; }
			var back = container.querySelector('a[data-back], .rc-back[data-back]');
			if (back) { back.setAttribute('href', S.all ? '#/' : (S.focus ? '#/garden?deck=' : '#/deck/') + S.deckId); }
		}

		function normaliseCard(card) {
			card = card || {};
			var tags = card.tags;
			if (typeof tags === 'string') {
				tags = tags.split(',').map(function (tag) { return tag.trim(); }).filter(Boolean);
			}
			return {
				id: card.id !== undefined ? card.id : card.cardId,
				front: card.front || card.question || '',
				back: card.back || card.answer || '',
				tags: Array.isArray(tags) ? tags : [],
				media: card.media || null,
				phase: typeof card.phase === 'number' ? card.phase : null
			};
		}

		function present(payload) {
			if (S.destroyed) { return; }
			payload = payload || {};
			var card = payload.card;
			if (!card) { noCards(); return; }
			S.current = normaliseCard(card);
			S.preview = payload.preview || null;
			if (payload.counts) {
				S.counts = {
					due: Number(payload.counts.due) || 0,
					new: Number(payload.counts.new) || 0,
					done: Number(payload.counts.done) || 0
				};
			}
			if (payload.deckId && !S.cram && !S.all) { S.deckId = parseInt(payload.deckId, 10) || S.deckId; }
			S.seen[S.current.id] = true;
			S.flipped = false;
			S.sending = false;
			S.shownAt = now();
			S.offlineCard = !!payload.offlineCard;

			refs.skeleton.hidden = true;
			refs.message.hidden = true;
			refs.card.hidden = false;
			refs.ratings.hidden = false;
			refs.hint.hidden = false;
			refs.card.classList.remove('is-flipped', 'is-revealed', 'is-enter', 'is-loading');
			/* Force a reflow so the entrance animation re-runs. */
			void refs.card.offsetWidth;
			refs.card.classList.add('is-enter');

			refs.front.innerHTML = markdown(S.current.front);
			refs.back.innerHTML = markdown(S.current.back);
			refs.frontMedia.innerHTML = mediaHtml(S.current.media, '');
			refs.backMedia.innerHTML = '';
			refs.tags.innerHTML = S.current.tags.map(function (tag) {
				return '<span class="rc-tag">' + esc(tag) + '</span>';
			}).join('');
			refs.tags.hidden = S.current.tags.length === 0;
			refs.card.setAttribute('aria-label', t('review.cardAria', 'Flashcard: {front}. Press Space to reveal the answer.', {
				front: plain(S.current.front).slice(0, 220)
			}));
			var frontFace = refs.card.querySelector('.rc-card-front');
			var backFace = refs.card.querySelector('.rc-card-back');
			if (frontFace) { frontFace.setAttribute('aria-hidden', 'false'); }
			if (backFace) { backFace.setAttribute('aria-hidden', 'true'); }
			refs.hint.textContent = t('review.flipHint', 'Tap the card or press Space to reveal');

			setRatingState(false);
			updateProgress();
			updateSub();
			updateTitle();
			live(t('review.live.card', 'Card {n} of {total}. Question: {front}', {
				n: S.cram ? S.cards.length + 1 : (S.counts.done || 0) + 1,
				total: S.cram ? (S.deckCards || '') : ((S.counts.due || 0) + (S.counts.new || 0) + (S.counts.done || 0)),
				front: plain(S.current.front).slice(0, 240)
			}));
			try { refs.card.focus({ preventScroll: true }); }
			catch (e) { try { refs.card.focus(); } catch (e2) { /* ignore */ } }
			if (S.extras) { S.extras.onPresent(); }
		}

		function toggleFlip(force) {
			if (!S.current || S.sending) { return; }
			var next = typeof force === 'boolean' ? force : !S.flipped;
			S.flipped = next;
			if (next && RC.fun) { RC.fun.flipped(); }
			refs.card.classList.toggle('is-flipped', next);
			refs.card.classList.toggle('is-revealed', next);
			var frontFace = refs.card.querySelector('.rc-card-front');
			var backFace = refs.card.querySelector('.rc-card-back');
			if (frontFace) { frontFace.setAttribute('aria-hidden', next ? 'true' : 'false'); }
			if (backFace) { backFace.setAttribute('aria-hidden', next ? 'false' : 'true'); }
			setRatingState(next);
			refs.hint.textContent = next
				? t('review.ratedHint', 'Rate with 1–4 or tap a button')
				: t('review.flipHint', 'Tap the card or press Space to reveal');
			refs.card.setAttribute('aria-label', next
				? t('review.cardAriaBack', 'Answer: {back}. Rate from 1 to 4.', { back: plain(S.current.back).slice(0, 220) })
				: t('review.cardAria', 'Flashcard: {front}. Press Space to reveal the answer.', { front: plain(S.current.front).slice(0, 220) }));
			if (next) {
				live(t('review.live.answer', 'Answer: {back}', { back: plain(S.current.back).slice(0, 240) }));
			}
			if (!next) { refs.card.focus({ preventScroll: true }); }
			if (S.extras) { S.extras.onFlip(next); }
		}

		function bumpCounts(rating) {
			if (S.counts.done !== undefined) { S.counts.done = (Number(S.counts.done) || 0) + 1; }
			if (S.current && S.current.phase === 0) {
				S.counts.new = Math.max(0, (Number(S.counts.new) || 0) - 1);
			} else {
				S.counts.due = Math.max(0, (Number(S.counts.due) || 0) - 1);
			}
			if (rating <= 1 && S.current && S.current.phase !== 0) {
				/* failed reviews come back today; the server count is authoritative */
			}
		}

		function applyCounts(res) {
			var payload = res && res.data ? res.data : res;
			if (payload && payload.counts) {
				S.counts = {
					due: Number(payload.counts.due) || 0,
					new: Number(payload.counts.new) || 0,
					done: Number(payload.counts.done) || 0
				};
			}
			updateProgress();
			updateSub();
		}

		function sendReview(payload) {
			return http('POST', 'api/review', payload);
		}

		function queueRecord(payload) {
			return queueCount().then(function (count) {
				if (count >= QUEUE_LIMIT) {
					toast(t('review.queueFull', 'The offline queue is full. Connect to sync.'), 'warn');
					return null;
				}
				return queuePut({
					clientId: payload.clientId,
					cardId: payload.cardId,
					rating: payload.rating,
					elapsedMs: payload.elapsedMs,
					reviewedAt: payload.reviewedAt,
					deckId: S.deckId,
					cram: S.cram ? 1 : 0,
					synced: false
				});
			});
		}

		function rate(rating) {
			if (!S.current || S.sending || !S.flipped || S.paused || S.finished) { return; }
			var card = S.current;
			var elapsed = Math.max(0, Math.min(3600000, Math.round(now() - S.shownAt)));
			var seconds = ratingPreview(rating);
			var payload = {
				cardId: card.id,
				rating: rating,
				elapsedMs: elapsed,
				clientId: uuid(),
				reviewedAt: new Date().toISOString(),
				deckId: S.deckId
			};
			if (S.cram) { payload.cram = 1; }
			if (S.focus) { payload.focus = S.focus; }
			var record = {
				cardId: card.id,
				front: plain(card.front).slice(0, 300),
				rating: rating,
				elapsedMs: elapsed,
				interval: seconds,
				queued: false,
				at: Date.now()
			};
			S.sending = true;
			refs.rateButtons.forEach(function (button) {
				button.disabled = true;
				if (parseInt(button.getAttribute('data-rating'), 10) === rating) { button.classList.add('is-busy'); }
			});

			sendReview(payload).then(function (res) {
				if (S.destroyed) { return; }
				S.sending = false;
				S.cards.push(record);
				if (RC.fun && !S.cram) { RC.fun.answered(rating, refs.card); } else if (RC.fun) { RC.fun.answered(rating, refs.card); }
				bumpCounts(rating);
				applyCounts(res);
				live(t('review.live.rated', '{rating}. Next card.', { rating: rateLabel(rating) }));
				maybeSlowNotice();
				var payloadNext = res && (res.data ? res.data : res);
				var next = payloadNext && payloadNext.next;
				if (next && next.card) { present(next); }
				else { loadNext(false); }
			}).catch(function (err) {
				if (S.destroyed) { return; }
				S.sending = false;
				if (isOfflineError(err)) {
					queueRecord(payload).then(function () {
						if (S.destroyed) { return; }
						record.queued = true;
						S.cards.push(record);
						bumpCounts(rating);
						updateProgress();
						updateSub();
						setOffline(true, S.queued + 1);
						toast(t('review.savedOffline', 'Saved offline. It will sync automatically.'), 'info');
						live(t('review.live.rated', '{rating}. Next card.', { rating: rateLabel(rating) }));
						loadNext(true);
					}).catch(function () {
						S.sending = false;
						setRatingState(true);
						toast(t('review.error.save', 'Could not save this answer. Try again.'), 'error');
					});
					return;
				}
				setRatingState(true);
				if (err.status === 404) {
					toast(t('review.gone', 'This card is no longer available.'), 'warn');
					S.seen[card.id] = true;
					loadNext(true);
					return;
				}
				toast((err && (err.message || err.data && err.data.error)) || t('review.error.save', 'Could not save this answer. Try again.'), 'error');
			});
		}

		function maybeSlowNotice() {
			if (S.slowWarned) { return; }
			var elapsed = S.cards.reduce(function (sum, item) { return sum + (item.elapsedMs || 0); }, 0);
			if (elapsed > 30 * 60 * 1000) {
				S.slowWarned = true;
				toast(t('review.slow', 'You have been reviewing for 30 minutes. A short break helps.'), 'info');
			}
		}

		function fetchNext() {
			var query = 'api/review/next?deck=' + encodeURIComponent(S.all ? 0 : S.deckId) + (S.cram ? '&cram=1' : '');
			if (S.cram && S.current && S.current.id) {
				query += '&exclude=' + encodeURIComponent(S.current.id);
			}
			if (S.focusCard) { query += '&card=' + S.focusCard; }
			else if (S.focus) { query += '&focus=' + S.focus; }
			return http('GET', query);
		}

		function fetchDeck() {
			if (S.all) { updateTitle(); return Promise.resolve(); }
			return http('GET', 'api/decks/' + encodeURIComponent(S.deckId)).then(function (deck) {
				if (S.destroyed) { return; }
				deck = deck || {};
				if (deck.title) { S.deckTitle = String(deck.title); }
				if (deck.lang) { S.deckLang = String(deck.lang); }
				S.deckCards = Number(deck.cards) || S.deckCards;
				updateTitle();
				updateProgress();
			}).catch(function () { /* the session works without deck metadata */ });
		}

		function fetchPool() {
			/* Used only as an offline fallback so a loaded deck can be reviewed without a network. */
			if (S.all) { return; }
			http('GET', 'api/decks/' + encodeURIComponent(S.deckId) + '/cards').then(function (res) {
				var rows = Array.isArray(res) ? res : (res && Array.isArray(res.cards) ? res.cards : []);
				if (S.destroyed || !rows.length) { return; }
				S.pool = rows.map(normaliseCard).filter(function (card) { return card.id && (!S.focusCard || Number(card.id) === S.focusCard); });
			}).catch(function () { /* optional */ });
		}

		function loadNext(fromOffline) {
			if (S.destroyed || S.finished) { return; }
			if (S.focusCard && S.cards.length) { noCards(); return; }
			if (fromOffline) { nextLocal(); return; }
			setLoading(true);
			fetchNext().then(function (payload) {
				if (S.destroyed) { return; }
				setLoading(false);
				payload = payload && payload.data ? payload.data : payload;
				if (!payload || payload.done || !payload.card) { noCards(); return; }
				present(payload);
			}).catch(function (err) {
				if (S.destroyed) { return; }
				setLoading(false);
				if (isOfflineError(err)) {
					setOffline(true);
					nextLocal();
					return;
				}
				if (err.status === 404 || err.status === 403) {
					noCards(err.status === 403
						? t('review.error.forbidden', 'You cannot review this deck.')
						: t('review.error.gone', 'This deck is no longer available.'));
					return;
				}
				showLoadError(err);
			});
		}

		function nextLocal() {
			var pool = S.pool.slice();
			while (pool.length) {
				var card = pool.shift();
				if (!card || S.seen[card.id]) { continue; }
				S.pool = pool;
				present({ card: card, counts: S.counts, preview: null, offlineCard: true });
				toast(t('review.offlineCard', 'Offline: intervals are calculated when the answer syncs.'), 'info');
				return;
			}
			if (S.cards.length > 0) {
				finishSession();
				return;
			}
			renderMessage({
				icon: ICON_PAUSE,
				title: t('review.offlineTitle', 'You are offline'),
				body: t('review.offlineBody', 'No card is available on this device. Reconnect to continue.'),
				actions: [
					{ label: t('review.retry', 'Retry'), primary: true, onClick: function () { loadNext(false); } },
					{ label: t('review.backToDeck', 'Back to deck'), onClick: function () { go('#/deck/' + S.deckId); } }
				]
			});
		}

		function noCards(customMessage) {
			if (S.destroyed) { return; }
			if (S.cards.length > 0) { finishSession(); return; }
			renderMessage({
				icon: ICON_DONE,
				title: t('review.empty.title', 'Nothing to review'),
				body: customMessage || t('review.empty.body', 'You are all caught up in this deck.'),
				actions: [
					{ label: t('review.backToDecks', 'All decks'), primary: true, onClick: function () { go('#/'); } },
					{ label: t('review.backToDeck', 'Back to deck'), onClick: function () { go('#/deck/' + S.deckId); } }
				]
			});
		}

		function showLoadError(err) {
			renderMessage({
				icon: ICON_PAUSE,
				title: t('review.error.title', 'Could not load the session'),
				body: (err && err.message) || t('review.error.body', 'Check your connection and try again.'),
				actions: [
					{ label: t('review.retry', 'Retry'), primary: true, onClick: function () { renderMessage(null); loadNext(false); } }
				]
			});
		}

		function renderMessage(spec) {
			refs.card.hidden = true;
			refs.skeleton.hidden = true;
			refs.ratings.hidden = true;
			refs.hint.hidden = true;
			refs.message.hidden = false;
			if (!spec) { refs.message.hidden = true; return; }
			refs.message.innerHTML = '' +
				'<div class="rc-empty-card">' +
					'<div class="rc-empty-icon" aria-hidden="true">' + (spec.icon || '') + '</div>' +
					'<h2>' + esc(spec.title || '') + '</h2>' +
					'<p>' + esc(spec.body || '') + '</p>' +
					'<div class="rc-empty-actions"></div>' +
				'</div>';
			var actions = refs.message.querySelector('.rc-empty-actions');
			(spec.actions || []).forEach(function (action) {
				var button = doc.createElement('button');
				button.type = 'button';
				button.className = 'rc-btn ' + (action.primary ? 'rc-btn--primary' : 'rc-btn--ghost');
				button.textContent = action.label;
				button.addEventListener('click', action.onClick);
				actions.appendChild(button);
			});
			if (spec.actions && spec.actions[0]) {
				try { actions.firstChild.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
			}
			live((spec.title || '') + '. ' + (spec.body || ''));
		}

		function errorMarkup(message) {
			return '<div class="rc-review"><div class="rc-empty-card rc-empty-card--error">' +
				'<div class="rc-empty-icon" aria-hidden="true">' + ICON_PAUSE + '</div>' +
				'<h1>' + esc(message || t('review.error.title', 'Could not load the session')) + '</h1>' +
				'<div class="rc-empty-actions"><button type="button" class="rc-btn rc-btn--primary" data-retry>' +
				esc(t('review.retry', 'Retry')) + '</button></div></div></div>';
		}

		function bindRetry(container, fn) {
			var button = container.querySelector('[data-retry]');
			if (button) { button.addEventListener('click', fn); }
		}

		function openPause() {
			if (!S.current || S.finished || S.paused) { return; }
			S.paused = true;
			S.pausedAt = now();
			refs.pause.hidden = false;
			if (refs.pauseStats) {
				refs.pauseStats.textContent = t('review.pauseStats', '{done} answered · {time}', {
					done: number(S.cards.length),
					time: duration(S.cards.reduce(function (sum, item) { return sum + (item.elapsedMs || 0); }, 0))
				});
			}
			live(t('review.paused', 'Session paused'));
			try { refs.resume.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
		}

		function closePause() {
			if (!S.paused) { return; }
			S.paused = false;
			refs.pause.hidden = true;
			S.shownAt += (now() - S.pausedAt);
			try { refs.card.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
			live(t('review.resumed', 'Session resumed'));
		}

		function onKeyDown(event) {
			if (!S || S.destroyed) { return; }
			if (S.paused) {
				if (event.key === 'Escape') { event.preventDefault(); closePause(); }
				return;
			}
			var target = event.target || {};
			var tag = String(target.tagName || '').toLowerCase();
			if (tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable) { return; }
			if (event.key === 'Escape') { event.preventDefault(); openPause(); return; }
			if (tag === 'button' || tag === 'a') { return; }
			if (event.key === ' ' || event.key === 'Spacebar' || event.key === 'Enter') {
				event.preventDefault();
				toggleFlip();
				return;
			}
			if (/^[1-4]$/.test(event.key)) {
				event.preventDefault();
				rate(parseInt(event.key, 10));
			}
		}

		function onPauseKey(event) {
			if (event.key !== 'Escape' || !S.paused) { return; }
			event.preventDefault();
			closePause();
		}

		function onVisibility() {
			if (doc.visibilityState === 'visible') { syncQueue(); }
		}

		function syncQueue() {
			if (syncing || S.destroyed || root.navigator.onLine === false) { return; }
			syncing = true;
			queueAll().then(function (items) {
				items.sort(function (a, b) {
					var ta = Date.parse(a.reviewedAt) || 0;
					var tb = Date.parse(b.reviewedAt) || 0;
					return ta - tb;
				});
				return items.reduce(function (chain, item) {
					return chain.then(function () {
						return sendReview({
							cardId: item.cardId,
							rating: item.rating,
							elapsedMs: item.elapsedMs,
							clientId: item.clientId,
							reviewedAt: item.reviewedAt,
							deckId: item.deckId,
							cram: item.cram
						}).then(function () {
							return queueDelete(item.clientId);
						}).catch(function (err) {
							if (err.status === 404 || err.status === 400) {
								/* Card or deck gone: drop it, never retry forever. */
								return queueDelete(item.clientId);
							}
							throw err;
						});
					});
				}, Promise.resolve());
			}).then(function () {
				return queueCount();
			}).then(function (count) {
				syncing = false;
				setOffline(count > 0 || root.navigator.onLine === false, count);
			}).catch(function () {
				syncing = false;
				queueCount().then(function (count) { setOffline(true, count); });
			});
		}

		function onOnline() {
			setOffline(false);
			syncQueue();
		}

		function onOffline() {
			setOffline(true);
		}

		function finishSession() {
			if (S.finished) { return; }
			S.finished = true;
			refs.ratings.hidden = true;
			refs.hint.hidden = true;
			updateProgress();
			var cards = S.cards.slice();
			var intervals = cards.map(function (card) { return card.interval; })
				.filter(function (value) { return value !== null && value !== undefined && isFinite(value); });
			var summary = {
				deckId: S.deckId,
				deckTitle: S.deckTitle,
				cram: S.cram,
				garden: !!S.focus,
				cards: cards.length,
				good: cards.filter(function (card) { return card.rating >= 2; }).length,
				again: cards.filter(function (card) { return card.rating === 1; }).length,
				againCards: cards.filter(function (card) { return card.rating === 1; })
					.map(function (card) { return { id: card.cardId, front: card.front }; })
					.slice(0, 30),
				time: cards.reduce(function (sum, card) { return sum + (card.elapsedMs || 0); }, 0),
				avgInterval: intervals.length
					? Math.round(intervals.reduce(function (a, b) { return a + b; }, 0) / intervals.length)
					: null,
				queued: cards.filter(function (card) { return card.queued; }).length,
				startedAt: S.startedAt,
				endedAt: Date.now()
			};
			S.lastSummary = summary;
			try { root.sessionStorage.setItem('rc.session.' + S.deckId, JSON.stringify(summary)); } catch (e) { /* ignore */ }
			live(t('review.done.title', 'Session complete'));
			if (RC.fun) { RC.fun.sessionEnd(); }
			stopSession();
			if (typeof RC.go === 'function' && !S.all) {
				try { RC.go('#/review/' + summary.deckId + '/done'); return; } catch (e) { /* fall through */ }
			}
			mountSummary(container, summary.deckId, { summary: summary });
		}

		/* ---- bind ---- */
		refs.card.addEventListener('click', function (event) {
			if (event.target && event.target.closest && event.target.closest('a,button')) { return; }
			toggleFlip();
		});
		refs.card.addEventListener('keydown', function (event) {
			/* Space/Enter are handled by the global keydown handler; stopping here
			 * would also fire the global one, so we only guard against scrolling. */
			if (event.key === ' ' || event.key === 'Spacebar' || event.key === 'Enter') {
				event.preventDefault();
			}
		});
		refs.rateButtons.forEach(function (button) {
			button.addEventListener('click', function () {
				rate(parseInt(button.getAttribute('data-rating'), 10));
			});
		});
		if (refs.pauseBtn) { refs.pauseBtn.addEventListener('click', openPause); }
		if (refs.resume) { refs.resume.addEventListener('click', closePause); }
		if (refs.end) {
			refs.end.addEventListener('click', function () {
				S.paused = false;
				if (refs.pause) { refs.pause.hidden = true; }
				finishSession();
			});
		}
		if (refs.pause) {
			refs.pause.addEventListener('keydown', function (event) {
				if (event.key !== 'Tab') { return; }
				var focusable = [refs.resume, refs.end].filter(Boolean);
				if (!focusable.length) { return; }
				var first = focusable[0];
				var last = focusable[focusable.length - 1];
				if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last.focus(); }
				else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
			});
		}
		doc.addEventListener('keydown', onKeyDown);
		doc.addEventListener('keydown', onPauseKey);
		doc.addEventListener('visibilitychange', onVisibility);
		root.addEventListener('online', onOnline);
		root.addEventListener('offline', onOffline);

		S.extras = setupExtras(container, S, refs, { flip: toggleFlip, rate: rate });

		S.destroy = function () {
			S.destroyed = true;
			if (S.extras) { S.extras.destroy(); }
			doc.removeEventListener('keydown', onKeyDown);
			doc.removeEventListener('keydown', onPauseKey);
			doc.removeEventListener('visibilitychange', onVisibility);
			root.removeEventListener('online', onOnline);
			root.removeEventListener('offline', onOffline);
		};
		activeSession = S;

		/* ---- start ---- */
		refs.card.hidden = true;
		refs.skeleton.hidden = false;
		updateTitle();
		updateProgress();
		if (S.cram) { updateSub(); }
		fetchDeck();
		fetchPool();
		queueCount().then(function (count) { setOffline(root.navigator.onLine === false || count > 0, count); });
		syncQueue();
		if (S.cram) {
			/* In cram mode every card is eligible: try the server queue first, then the local pool. */
			fetchNext().then(function (payload) {
				if (S.destroyed) { return; }
				payload = payload && payload.data ? payload.data : payload;
				if (payload && payload.card) { present(payload); }
				else { loadNext(false); }
			}).catch(function (err) {
				if (S.destroyed) { return; }
				if (isOfflineError(err)) { nextLocal(); } else { showLoadError(err); }
			});
		} else {
			loadNext(false);
		}
	}

	/* ------------------------------------------------------------------ */
	/* Session summary                                                    */
	/* ------------------------------------------------------------------ */

	function readSummary(deckId) {
		try {
			var raw = root.sessionStorage.getItem('rc.session.' + deckId);
			if (raw) { return JSON.parse(raw); }
		} catch (e) { /* ignore */ }
		return null;
	}

	function summaryFromApi(data, deckId, deckTitle) {
		data = data || {};
		var reviews = Number(data.reviews || data.total || 0);
		return {
			deckId: deckId,
			deckTitle: deckTitle || '',
			fromApi: true,
			cards: reviews,
			good: Number(data.correct || 0),
			again: Number(data.again || 0),
			againCards: [],
			time: Number(data.minutes || 0) * 60000,
			avgInterval: null,
			queued: 0,
			streak: data.streak === undefined ? null : Number(data.streak),
			longestStreak: data.longestStreak,
			retention: data.retention
		};
	}

	function mountSummary(container, deckId, params) {
		params = params || {};
		ensureStyle('recall.css');
		var cached = params.summary || (deckId ? readSummary(deckId) : null);
		var title = (cached && cached.deckTitle) || params.title || '';

		function render(summary, loading) {
			container.innerHTML = summaryShell(summary, deckId, title, loading);
			if (RC.fun && summary && !loading) { RC.fun.decorateSummary(container, summary); }
			container.querySelectorAll('[data-nav]').forEach(function (button) {
				button.addEventListener('click', function () {
					go(button.getAttribute('data-nav'));
				});
			});
			if (summary && summary.againCards && summary.againCards.length) {
				var againButton = container.querySelector('[data-review-again]');
				if (againButton) {
					againButton.addEventListener('click', function () {
						go('#/review/' + summary.deckId);
					});
				}
			}
		}

		render(cached, !cached);

		var query = 'api/review/summary' + (deckId ? '?deck=' + encodeURIComponent(deckId) : '');
		http('GET', query).then(function (data) {
			data = data && data.data ? data.data : data;
			if (!dealive(container)) { return; }
			var summary = cached;
			if (!summary) {
				summary = summaryFromApi(data, deckId, title);
			} else if (summary.streak === undefined || summary.streak === null) {
				summary.streak = data && data.streak !== undefined ? Number(data.streak) : null;
				summary.longestStreak = data && data.longestStreak;
			} else {
				summary.longestStreak = summary.longestStreak || (data && data.longestStreak);
			}
			render(summary, false);
		}).catch(function () {
			if (cached && dealive(container)) { render(cached, false); }
		});
	}

	function dealive(container) {
		return container && doc.documentElement.contains(container);
	}

	function summaryShell(summary, deckId, fallbackTitle, loading) {
		var title = (summary && summary.deckTitle) || fallbackTitle || '';
		var body;
		if (loading && !summary) {
			body = '<div class="rc-skeleton rc-skeleton--done" aria-hidden="true"><span></span><span></span><span></span></div>' +
				'<p class="rc-muted">' + esc(t('review.loadingSummary', 'Loading summary…')) + '</p>';
		} else if (!summary) {
			body = '<div class="rc-empty-card"><h2>' + esc(t('review.done.noData', 'Session data is not available.')) + '</h2>' +
				'<div class="rc-empty-actions">' +
				'<button type="button" class="rc-btn rc-btn--primary" data-nav="#/">' + esc(t('review.backToDecks', 'All decks')) + '</button>' +
				'</div></div>';
		} else {
			var streak = (summary.streak === null || summary.streak === undefined) ? '—' : number(summary.streak);
			var avg = summary.avgInterval === null || summary.avgInterval === undefined
				? '—'
				: intervalShort(summary.avgInterval);
			var accuracy = summary.cards > 0 ? summary.good / summary.cards : 0;
			var list = '';
			if (summary.againCards && summary.againCards.length) {
				list = '<section class="rc-done-list" aria-labelledby="rc-again-title">' +
					'<h2 id="rc-again-title">' + esc(t('review.done.toReview', 'Cards to review again')) + '</h2>' +
					'<ul>' + summary.againCards.map(function (card) {
						return '<li>' + esc(card.front || ('#' + card.id)) + '</li>';
					}).join('') + '</ul></section>';
			}
			var queueNote = summary.queued
				? '<p class="rc-done-note">' + esc(t('review.done.queued', '{n} answers are saved offline and will sync automatically.', { n: number(summary.queued) })) + '</p>'
				: '';
			body = '' +
				'<div class="rc-done-hero">' +
					'<span class="rc-done-icon" aria-hidden="true">' + ICON_DONE + '</span>' +
					'<h1>' + esc(summary.fromApi && !summary.cards ? t('review.done.title', 'Session complete') : t('review.done.title', 'Session complete')) + '</h1>' +
					'<p class="rc-muted">' + esc(summary.fromApi
						? t('review.done.todaySub', 'Today in this deck')
						: t('review.done.sub', 'You reviewed {n} cards in {time}', { n: number(summary.cards), time: duration(summary.time) })) + '</p>' +
					queueNote +
				'</div>' +
				'<div class="rc-stats-grid">' +
					statTile(number(summary.cards), t('review.done.cards', 'Cards'), '') +
					statTile(number(summary.good) + (summary.cards ? ' · ' + percent(accuracy) : ''), t('review.done.good', 'Correct'), 'good') +
					statTile(number(summary.again), t('review.done.again', 'Again'), 'again') +
					statTile(duration(summary.time), t('review.done.time', 'Time'), '') +
					statTile(avg, t('review.done.avg', 'Avg. interval'), '') +
					statTile(streak, t('review.done.streak', 'Streak'), 'streak') +
				'</div>' +
				list +
				'<div class="rc-done-actions">' +
					(summary.garden
						? '<button type="button" class="rc-btn rc-btn--primary" data-nav="#/garden?deck=' + esc(summary.deckId || deckId || '') + '">' +
							esc(t('review.backToGarden', 'Back to the garden')) + '</button>'
						: '') +
					(summary.againCards && summary.againCards.length
						? '<button type="button" class="rc-btn ' + (summary.garden ? 'rc-btn--ghost' : 'rc-btn--primary') + '" data-review-again>' + esc(t('review.done.againBtn', 'Review again')) + '</button>'
						: '') +
					'<button type="button" class="rc-btn rc-btn--ghost" data-nav="#/deck/' + esc(summary.deckId || deckId || '') + '">' +
						esc(t('review.backToDeck', 'Back to deck')) + '</button>' +
					'<button type="button" class="rc-btn rc-btn--ghost" data-nav="#/">' + esc(t('review.backToDecks', 'All decks')) + '</button>' +
				'</div>';
		}
		return '' +
			'<div class="rc-review rc-done">' +
				'<header class="rc-done-head">' +
					'<button type="button" class="rc-iconbtn" data-nav="#/deck/' + esc(deckId || '') + '" aria-label="' + esc(t('review.backToDeck', 'Back to deck')) + '">' + ICON_BACK + '</button>' +
					'<div>' +
						(title ? '<p class="rc-done-deck">' + esc(title) + '</p>' : '') +
					'</div>' +
				'</header>' +
				body +
				'<div class="rc-sr" aria-live="polite">' + esc(t('review.done.title', 'Session complete')) + '</div>' +
			'</div>';
	}

	function statTile(value, label, tone) {
		return '<div class="rc-stat' + (tone ? ' rc-stat--' + tone : '') + '">' +
			'<span class="rc-stat-value">' + esc(value) + '</span>' +
			'<span class="rc-stat-label">' + esc(label) + '</span>' +
			'</div>';
	}

	/* ------------------------------------------------------------------ */
	/* Markup                                                             */
	/* ------------------------------------------------------------------ */

	function rateButtonsMarkup() {
		return RATES.map(function (rate) {
			return '<button type="button" class="rc-rate rc-rate--' + rate.key + '" data-rating="' + rate.n + '" disabled>' +
				'<kbd class="rc-kbd" aria-hidden="true">' + rate.n + '</kbd>' +
				'<span class="rc-rate-name">' + esc(t('review.rate.' + rate.key, rate.label)) + '</span>' +
				'<span class="rc-rate-when" data-rate-when aria-hidden="true"></span>' +
				'</button>';
		}).join('');
	}

	function reviewShell(state) {
		var title = state.deckTitle ? esc(state.deckTitle) : esc(t('review.title', 'Review'));
		return '' +
		'<div class="rc-review" data-rc-review>' +
			'<header class="rc-review-head">' +
				'<a class="rc-iconbtn rc-back" data-back href="#/deck/' + esc(state.deckId) + '" aria-label="' + esc(t('review.backToDeck', 'Back to deck')) + '">' + ICON_BACK + '</a>' +
				'<div class="rc-review-heading">' +
					'<h1 class="rc-review-title" data-title>' + title + '</h1>' +
					'<p class="rc-review-sub" data-sub>' + esc(t('review.loading', 'Loading session')) + '</p>' +
				'</div>' +
				'<span class="rc-chip rc-chip--cram" data-cram hidden>' + esc(t('review.cram', 'Cram')) + '</span>' +
				'<span class="rc-chip rc-chip--offline" data-offline hidden>' +
					'<span class="rc-dot" aria-hidden="true"></span><span data-offline-text>' + esc(t('review.offline', 'Offline')) + '</span>' +
				'</span>' +
				'<button type="button" class="rc-iconbtn" data-pause aria-label="' + esc(t('review.pause', 'Pause session')) + '" title="Esc">' + ICON_PAUSE + '</button>' +
			'</header>' +
			'<div class="rc-progress-row">' +
				'<div class="rc-progress" data-progressbar role="progressbar" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0" aria-label="' + esc(t('review.progress', 'Session progress')) + '">' +
					'<span class="rc-progress-fill" data-progress></span>' +
				'</div>' +
				'<span class="rc-counter" data-counter aria-live="off">0/0</span>' +
			'</div>' +
			'<main class="rc-stage">' +
				'<div class="rc-skeleton" data-skeleton aria-hidden="true"><span></span><span></span><span></span></div>' +
				'<article class="rc-card3d" data-card tabindex="0" aria-roledescription="' + esc(t('review.flashcard', 'flashcard')) + '" hidden>' +
					'<div class="rc-card-inner">' +
						'<div class="rc-card-face rc-card-front">' +
							'<div class="rc-tags" data-tags hidden></div>' +
							'<div class="rc-card-text" data-front></div>' +
							'<div class="rc-card-media" data-front-media></div>' +
							'<p class="rc-card-hint" data-hint>' + esc(t('review.flipHint', 'Tap the card or press Space to reveal')) + '</p>' +
						'</div>' +
						'<div class="rc-card-face rc-card-back" aria-hidden="true">' +
							'<div class="rc-card-label">' + esc(t('review.answer', 'Answer')) + '</div>' +
							'<div class="rc-card-text" data-back></div>' +
							'<div class="rc-card-media" data-back-media></div>' +
						'</div>' +
					'</div>' +
				'</article>' +
				'<div class="rc-empty" data-message hidden></div>' +
			'</main>' +
			'<div class="rc-ratings" data-ratings role="group" aria-label="' + esc(t('review.rateGroup', 'Rate your answer')) + '">' +
				rateButtonsMarkup() +
			'</div>' +
			'<p class="rc-keys" data-keys>' + esc(t('review.keys', 'Space flips · 1–4 rate · Esc pauses')) + '</p>' +
			'<div class="rc-sr" data-live aria-live="polite" role="status"></div>' +
			'<div class="rc-pause" data-pause-dialog hidden>' +
				'<div class="rc-pause-card" role="dialog" aria-modal="true" aria-labelledby="rc-pause-title">' +
					'<h2 id="rc-pause-title">' + esc(t('review.pauseTitle', 'Session paused')) + '</h2>' +
					'<p class="rc-pause-stats" data-pause-stats></p>' +
					'<div class="rc-pause-actions">' +
						'<button type="button" class="rc-btn rc-btn--primary" data-resume>' + esc(t('review.resume', 'Resume')) + '</button>' +
						'<button type="button" class="rc-btn rc-btn--ghost" data-end>' + esc(t('review.end', 'End session')) + '</button>' +
					'</div>' +
					'<p class="rc-pause-hint">' + esc(t('review.pauseHint', 'Esc resumes. Progress is kept.')) + '</p>' +
				'</div>' +
			'</div>' +
		'</div>';
	}

	/* ------------------------------------------------------------------ */
	/* Service worker registration helper                                 */
	/* ------------------------------------------------------------------ */

	if (typeof RC.registerServiceWorker !== 'function') {
		RC.registerServiceWorker = function () {
			try {
				if (!('serviceWorker' in root.navigator)) { return Promise.resolve(false); }
				var scope = BASE;
				var script = BASE + 'asset/sw.js';
				return root.navigator.serviceWorker.register(script, { scope: scope }).then(function (registration) {
					try { registration.addEventListener('updatefound', function () { /* update picked up on next load */ }); }
					catch (e) { /* ignore */ }
					return registration;
				}).catch(function () { return false; });
			} catch (e) {
				return Promise.resolve(false);
			}
		};
	}

	RC.mountReview = mountReview;
	RC.reviewMount = mountReview;
	if (!RC.reviewSummary) { RC.reviewSummary = mountSummary; }
	if (typeof RC.api !== 'function') { RC.api = http; }
})();
