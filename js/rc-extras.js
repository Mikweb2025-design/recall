/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — everyday helpers: global search over all cards, the card of the day,
 * quick bulk entry, light/dark toggle, keyboard shortcut sheet and the deck tilt effect.
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.core || RC.extras) {
		return;
	}
	var esc = RC.esc;

	var TT = {
		'search': ['Search', 'Suche', 'Cerca'],
		'search.ph': ['Search all your cards…', 'Alle Karten durchsuchen …', 'Cerca in tutte le carte…'],
		'search.sub': ['Questions, answers and tags across every deck.', 'Fragen, Antworten und Tags in allen Decks.', 'Domande, risposte e tag in tutti i mazzi.'],
		'search.none': ['Nothing found. Try another word.', 'Nichts gefunden. Versuch ein anderes Wort.', 'Nessun risultato. Prova un’altra parola.'],
		'search.hits': ['{n} cards found', '{n} Karten gefunden', '{n} carte trovate'],
		'search.loading': ['Loading your cards…', 'Karten werden geladen …', 'Carico le carte…'],
		'search.open': ['Open deck', 'Deck öffnen', 'Apri mazzo'],
		'cotd': ['Card of the day', 'Karte des Tages', 'Carta del giorno'],
		'cotd.tap': ['Tap to reveal', 'Tippen zum Aufdecken', 'Tocca per scoprire'],
		'cotd.next': ['Another one', 'Noch eine', 'Un’altra'],
		'bulk': ['Quick entry', 'Schnelleingabe', 'Inserimento rapido'],
		'bulk.hint': ['One card per line: question ; answer  (also |, tab, = or " - ")', 'Eine Karte pro Zeile: Frage ; Antwort  (auch |, Tab, = oder " - ")', 'Una carta per riga: domanda ; risposta  (anche |, tab, = o " - ")'],
		'bulk.ph': ['Paris ; capital of France\nH2O ; water', 'Hauptstadt von Frankreich ; Paris\nH2O ; Wasser', 'Capitale della Francia ; Parigi\nH2O ; acqua'],
		'bulk.count': ['{n} cards ready', '{n} Karten erkannt', '{n} carte pronte'],
		'bulk.add': ['Add cards', 'Karten hinzufügen', 'Aggiungi carte'],
		'bulk.done': ['{a} added, {s} skipped (duplicates)', '{a} hinzugefügt, {s} übersprungen (Duplikate)', '{a} aggiunte, {s} saltate (duplicati)'],
		'all': ['Review all due cards', 'Alle fälligen Karten lernen', 'Ripassa tutte le carte'],
		'all.sub': ['{n} cards from every deck, mixed', '{n} Karten aus allen Decks, gemischt', '{n} carte da tutti i mazzi, mescolate'],
		'theme': ['Light / dark', 'Hell / dunkel', 'Chiaro / scuro'],
		'keys': ['Keyboard shortcuts', 'Tastenkürzel', 'Scorciatoie da tastiera'],
		'k.flip': ['Flip the card', 'Karte umdrehen', 'Gira la carta'],
		'k.rate': ['Rate: again, hard, good, easy', 'Bewerten: nochmal, schwer, gut, leicht', 'Valuta: di nuovo, difficile, bene, facile'],
		'k.read': ['Read aloud', 'Vorlesen', 'Leggi ad alta voce'],
		'k.pause': ['Pause the session', 'Sitzung pausieren', 'Metti in pausa'],
		'k.search': ['Search all cards', 'Alle Karten suchen', 'Cerca in tutte le carte'],
		'k.go': ['Go to: decks, review, play, stats', 'Gehe zu: Decks, Wiederholen, Spielen, Statistik', 'Vai a: mazzi, ripasso, gioca, statistiche'],
		'k.help': ['This help', 'Diese Hilfe', 'Questo aiuto'],
		'close': ['Close', 'Schließen', 'Chiudi']
	};
	function li() { var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'de'; return l === 'en' ? 0 : l === 'it' ? 2 : 1; }
	function xt(k, v) {
		var r = TT[k];
		var s = r ? (r[li()] || r[1]) : k;
		if (v) { Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(String(v[x])); }); }
		return s;
	}
	function plain(s, max) {
		s = String(s == null ? '' : s).replace(/<[^>]+>/g, ' ').replace(/[*_`#>]+/g, '').replace(/\s+/g, ' ').trim();
		return max && s.length > max ? s.slice(0, max - 1) + '…' : s;
	}

	/* ------------------------------------------------------- all cards cache */

	var cache = { at: 0, decks: [], cards: [] };
	function allCards(force) {
		if (!force && cache.at && Date.now() - cache.at < 60000) { return Promise.resolve(cache); }
		return RC.api.get('/api/decks', { silent: true }).then(function (d) {
			var decks = Array.isArray(d) ? d : (d && d.decks) || [];
			return Promise.all(decks.map(function (deck) {
				return RC.api.get('/api/decks/' + deck.id + '/cards?perPage=200', { silent: true }).then(function (r) {
					return ((r && r.cards) || (Array.isArray(r) ? r : [])).map(function (c) {
						return { id: c.id, deckId: deck.id, deck: deck.title, color: deck.color, front: plain(c.front), back: c.back == null ? null : plain(c.back), tags: (c.tags || []).join(' ') };
					});
				}).catch(function () { return []; });
			})).then(function (lists) {
				cache = { at: Date.now(), decks: decks, cards: [].concat.apply([], lists) };
				return cache;
			});
		});
	}

	/* ---------------------------------------------------------------- search */

	function mark(text, q) {
		var s = esc(text);
		if (!q) { return s; }
		var i = text.toLowerCase().indexOf(q.toLowerCase());
		if (i < 0) { return s; }
		return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
	}
	function viewSearch(main, route) {
		main.removeAttribute('aria-busy');
		var q0 = (route && route.query && route.query.q) || '';
		main.innerHTML = '<div class="rc-page-head"><div class="rc-page-head__row"><div class="rc-page-head__text"><p class="rc-eyebrow">🔎 Recall</p><h1 class="rc-h1">' + esc(xt('search')) + '</h1><p class="rc-sub">' + esc(xt('search.sub')) + '</p></div></div></div>' +
			'<label class="rc-bigsearch"><span aria-hidden="true">🔎</span><input type="search" id="rc-gsearch" autocomplete="off" placeholder="' + esc(xt('search.ph')) + '" value="' + esc(q0) + '"></label>' +
			'<p class="rc-muted" id="rc-gsearch-meta">' + esc(xt('search.loading')) + '</p><div id="rc-gsearch-res" class="rc-results"></div>';
		var input = main.querySelector('#rc-gsearch'), res = main.querySelector('#rc-gsearch-res'), meta = main.querySelector('#rc-gsearch-meta');
		input.focus();
		function run() {
			var q = input.value.trim();
			var words = q.toLowerCase().split(/\s+/).filter(Boolean);
			if (!words.length) { meta.textContent = cache.cards.length ? xt('search.hits', { n: cache.cards.length }) : ''; res.innerHTML = ''; return; }
			var hits = cache.cards.filter(function (c) {
				var hay = (c.front + ' ' + (c.back || '') + ' ' + c.tags + ' ' + c.deck).toLowerCase();
				return words.every(function (w) { return hay.indexOf(w) >= 0; });
			}).slice(0, 80);
			meta.textContent = hits.length ? xt('search.hits', { n: hits.length }) : xt('search.none');
			res.innerHTML = hits.map(function (c, i) {
				return '<a class="rc-result" href="#/deck/' + c.deckId + '" style="--cc:' + esc(c.color || '#0d9488') + ';animation-delay:' + Math.min(i, 12) * 0.025 + 's">' +
					'<span class="rc-result__deck">' + esc(c.deck) + '</span><strong>' + mark(c.front, words[0]) + '</strong>' +
					(c.back ? '<span class="rc-result__back">' + mark(plain(c.back, 160), words[0]) + '</span>' : '') + '</a>';
			}).join('');
		}
		var timer = null;
		input.addEventListener('input', function () { window.clearTimeout(timer); timer = window.setTimeout(run, 120); });
		return allCards(false).then(run);
	}

	/* --------------------------------------------------------- card of the day */

	function cardOfDay(main) {
		if (!main || !main.isConnected || main.querySelector('.rc-cotd')) { return; }
		allCards(false).then(function (c) {
			var pool = c.cards.filter(function (x) { return x.back; });
			if (!pool.length || !main.isConnected || main.querySelector('.rc-cotd')) { return; }
			var d = new Date();
			var seed = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
			var idx = seed % pool.length;
			var box = document.createElement('section');
			box.className = 'rc-cotd';
			function paint() {
				var card = pool[idx % pool.length];
				box.innerHTML = '<h2 class="rc-h2">✨ ' + esc(xt('cotd')) + '</h2>' +
					'<button type="button" class="rc-cotd__card" style="--cc:' + esc(card.color || '#0d9488') + '" aria-label="' + esc(xt('cotd.tap')) + '"><span class="rc-cotd__in">' +
					'<span class="rc-cotd__face rc-cotd__front"><small>' + esc(card.deck) + '</small><strong>' + esc(plain(card.front, 140)) + '</strong><em>' + esc(xt('cotd.tap')) + '</em></span>' +
					'<span class="rc-cotd__face rc-cotd__back"><small>' + esc(card.deck) + '</small><strong>' + esc(plain(card.back, 180)) + '</strong></span></span></button>' +
					(pool.length > 1 ? '<button type="button" class="rc-btn rc-btn--sm rc-cotd__next">🎲 ' + esc(xt('cotd.next')) + '</button>' : '');
				var cardBtn = box.querySelector('.rc-cotd__card');
				cardBtn.addEventListener('click', function () { cardBtn.classList.toggle('is-flipped'); if (RC.fun) { RC.fun.sound('flip'); } });
				var nx = box.querySelector('.rc-cotd__next');
				if (nx) { nx.addEventListener('click', function () { idx = (idx + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length; paint(); }); }
			}
			paint();
			var anchor = main.querySelector('.rc-myclasses') || main.querySelector('.rc-forclass') || main.querySelector('.rc-hero');
			if (anchor && anchor.nextSibling) { anchor.parentNode.insertBefore(box, anchor.nextSibling); } else { main.appendChild(box); }
		});
	}

	/* ------------------------------------------------------- review-all banner */

	function allBanner(main) {
		RC.api.get('/api/decks', { silent: true }).then(function (d) {
			var decks = Array.isArray(d) ? d : (d && d.decks) || [];
			var n = decks.reduce(function (s, x) { var t = x.today || {}; return s + (Number(t.due) || 0) + (Number(t.new) || 0); }, 0);
			var host = main.querySelector('#rc-review-pick');
			if (!n || decks.length < 2 || !host || main.querySelector('.rc-allbanner')) { return; }
			var a = document.createElement('a');
			a.className = 'rc-allbanner'; a.href = '#/review/all';
			a.innerHTML = '<span class="rc-allbanner__ico">🚀</span><span><strong>' + esc(xt('all')) + '</strong><small>' + esc(xt('all.sub', { n: n })) + '</small></span><span class="rc-allbanner__go">→</span>';
			host.parentNode.insertBefore(a, host);
		}).catch(function () { /* optional */ });
	}

	/* --------------------------------------------------------------- bulk add */

	function normalise(line) {
		if (/[|\t]/.test(line)) { return line; }
		var m = line.match(/\s*(;| = | - | – | — )\s*/);
		return m ? line.slice(0, m.index) + ' | ' + line.slice(m.index + m[0].length) : line;
	}
	function bulkPanel(main, deckId) {
		var list = main.querySelector('#rc-deck-cards');
		if (!list || main.querySelector('.rc-bulk')) { return; }
		var box = document.createElement('details');
		box.className = 'rc-panel rc-bulk';
		box.innerHTML = '<summary>⚡ ' + esc(xt('bulk')) + '</summary><p class="rc-field__hint">' + esc(xt('bulk.hint')) + '</p>' +
			'<textarea class="rc-textarea" rows="6" placeholder="' + esc(xt('bulk.ph')) + '"></textarea>' +
			'<div class="rc-bulk__row"><span class="rc-muted" data-count></span><button type="button" class="rc-btn rc-btn--primary" disabled>' + esc(xt('bulk.add')) + '</button></div>';
		var panel = list.closest('.rc-panel') || list.parentNode;
		panel.parentNode.insertBefore(box, panel);
		var ta = box.querySelector('textarea'), btn = box.querySelector('button'), cnt = box.querySelector('[data-count]');
		function lines() { return ta.value.split('\n').map(function (l) { return normalise(l.trim()); }).filter(function (l) { return /\S\s*[|\t]\s*\S/.test(l); }); }
		ta.addEventListener('input', function () { var n = lines().length; cnt.textContent = n ? xt('bulk.count', { n: n }) : ''; btn.disabled = !n; });
		btn.addEventListener('click', function () {
			btn.disabled = true;
			RC.api.post('/api/decks/' + deckId + '/cards', { bulk: lines().join('\n') }).then(function (r) {
				RC.toast(xt('bulk.done', { a: (r && r.added) || 0, s: (r && r.skipped) || 0 }), 'success');
				if (RC.fun) { RC.fun.sound('win'); RC.fun.confetti({ count: 60 }); }
				cache.at = 0;
				if (RC.app) { RC.app.route(); }
			}).catch(function (e) { btn.disabled = false; RC.toast((e && e.message) || 'Error', 'error'); });
		});
	}

	/* ---------------------------------------------------- theme & shortcuts */

	function toggleTheme() {
		var dark = document.documentElement.getAttribute('data-theme') === 'dark';
		if (RC.theme && RC.theme.set) { RC.theme.set(dark ? 'light' : 'dark'); } else { document.documentElement.setAttribute('data-theme', dark ? 'light' : 'dark'); }
	}
	function shortcutSheet() {
		if (document.querySelector('.rc-keys')) { return; }
		var rows = [['Space', 'k.flip'], ['1 2 3 4', 'k.rate'], ['R', 'k.read'], ['Esc', 'k.pause'], ['/', 'k.search'], ['g d · g r · g p · g s', 'k.go'], ['?', 'k.help']];
		var w = document.createElement('div');
		w.className = 'rc-overlay rc-keys';
		w.innerHTML = '<div class="rc-overlay__card" role="dialog" aria-modal="true" aria-label="' + esc(xt('keys')) + '"><h2>⌨️ ' + esc(xt('keys')) + '</h2><dl>' +
			rows.map(function (r) { return '<dt>' + r[0].split(' ').map(function (k) { return k === '·' ? ' · ' : '<kbd>' + esc(k) + '</kbd>'; }).join('') + '</dt><dd>' + esc(xt(r[1])) + '</dd>'; }).join('') +
			'</dl><button type="button" class="rc-btn rc-btn--primary">' + esc(xt('close')) + '</button></div>';
		document.body.appendChild(w);
		function close() { if (w.parentNode) { w.parentNode.removeChild(w); } document.removeEventListener('keydown', onKey); }
		function onKey(e) { if (e.key === 'Escape') { close(); } }
		w.addEventListener('click', function (e) { if (e.target === w || e.target.tagName === 'BUTTON') { close(); } });
		document.addEventListener('keydown', onKey);
		w.querySelector('button').focus();
	}
	var gPending = false;
	document.addEventListener('keydown', function (e) {
		var tag = (e.target && e.target.tagName) || '';
		if (/INPUT|TEXTAREA|SELECT/.test(tag) || e.target.isContentEditable || e.metaKey || e.ctrlKey || e.altKey) { return; }
		if (/^#\/(review\/|play\/|live\/)/.test(window.location.hash)) { return; }
		if (e.key === '?') { e.preventDefault(); shortcutSheet(); return; }
		if (e.key === '/') { e.preventDefault(); window.location.hash = '#/search'; return; }
		if (e.key === 'g') { gPending = true; window.setTimeout(function () { gPending = false; }, 900); return; }
		if (gPending) {
			var map = { d: '#/', r: '#/review', p: '#/play', s: '#/stats', l: '#/library', k: '#/classes' };
			if (map[e.key]) { e.preventDefault(); window.location.hash = map[e.key]; }
			gPending = false;
		}
	});

	/** Search + theme buttons in the top bar and the sidebar. */
	function mountTools() {
		var top = document.querySelector('.rc-topbar');
		if (top && !top.querySelector('.rc-tool')) {
			var html = '<a class="rc-tool" href="#/search" aria-label="' + esc(xt('search')) + '">🔎</a><button type="button" class="rc-tool" data-theme-toggle aria-label="' + esc(xt('theme')) + '">🌓</button>';
			var user = top.querySelector('.rc-topbar__user') || top.lastChild;
			var tmp = document.createElement('span'); tmp.className = 'rc-tools'; tmp.innerHTML = html;
			top.insertBefore(tmp, user);
		}
		var brand = document.querySelector('.rc-sidebar .rc-brand');
		if (brand && !document.querySelector('.rc-sidesearch')) {
			var a = document.createElement('a');
			a.className = 'rc-sidesearch'; a.href = '#/search';
			a.innerHTML = '<span>🔎 ' + esc(xt('search')) + '</span><kbd>/</kbd>';
			brand.parentNode.insertBefore(a, brand.nextSibling);
			var tb = document.createElement('button');
			tb.type = 'button'; tb.className = 'rc-nclink'; tb.setAttribute('data-theme-toggle', ''); tb.textContent = '🌓 ' + xt('theme');
			var foot = document.querySelector('.rc-sidebar__foot');
			if (foot) { foot.insertBefore(tb, foot.firstChild); }
		}
		Array.prototype.forEach.call(document.querySelectorAll('[data-theme-toggle]'), function (b) {
			if (!b._rc) { b._rc = 1; b.addEventListener('click', toggleTheme); }
		});
	}

	/* ------------------------------------------------------------ deck tilt */

	var fine = false;
	try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ignore */ }
	if (fine) {
		document.addEventListener('pointermove', function (e) {
			var el = e.target && e.target.closest && e.target.closest('.rc-deck, .rc-gamecard, .rc-tpl, .rc-classcard');
			if (!el) { return; }
			var r = el.getBoundingClientRect();
			var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
			el.style.transform = 'perspective(900px) rotateY(' + (x * 7).toFixed(2) + 'deg) rotateX(' + (-y * 7).toFixed(2) + 'deg) translateY(-4px)';
			el.style.setProperty('--mx', ((x + 0.5) * 100).toFixed(1) + '%');
			el.style.setProperty('--my', ((y + 0.5) * 100).toFixed(1) + '%');
		});
		document.addEventListener('pointerout', function (e) {
			var el = e.target && e.target.closest && e.target.closest('.rc-deck, .rc-gamecard, .rc-tpl, .rc-classcard');
			if (el && !el.contains(e.relatedTarget)) { el.style.transform = ''; }
		});
	}

	RC.extras = { search: viewSearch, cardOfDay: cardOfDay, allBanner: allBanner, bulkPanel: bulkPanel, mountTools: mountTools, shortcuts: shortcutSheet, t: xt };
})();
