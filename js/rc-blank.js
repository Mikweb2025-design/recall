/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — Blank Page ("Leeres Blatt" / "Foglio bianco").
 * Free recall: the learner writes everything they remember about a deck, and every card that shows up
 * on the page lights up. GET /api/blank delivers the cards with their short terms and FSRS chance; the
 * matching runs here, so what is written never leaves the device. All text enters the DOM escaped.
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.core || RC.blank) {
		return;
	}
	var esc = RC.esc;
	var KEY = 'rc.blank.v1';
	var MAX = 20000;
	var RESCUE = 10;
	var LIST = 100;

	/* prettier-ignore */
	var TT = {
		'title': ['Blank Page', 'Leeres Blatt', 'Foglio bianco'],
		'sub': ['No questions, no options. Write everything you remember about a deck and watch your cards light up one by one.', 'Keine Fragen, keine Auswahl. Schreib alles auf, was du über ein Deck noch weißt, und sieh zu, wie deine Karten eine nach der anderen aufleuchten.', 'Nessuna domanda, nessuna scelta. Scrivi tutto quello che ricordi di un mazzo e guarda le tue carte accendersi una dopo l’altra.'],
		'deck': ['Deck', 'Deck', 'Mazzo'],
		'loading': ['Laying out your cards…', 'Deine Karten werden ausgelegt …', 'Sto disponendo le tue carte…'],
		'failed': ['That did not work. Please try again.', 'Das hat nicht geklappt. Bitte versuche es noch einmal.', 'Non ha funzionato. Riprova.'],
		'retry': ['Try again', 'Noch einmal', 'Riprova'],
		'nocards.t': ['Nothing to remember yet', 'Noch nichts zu erinnern', 'Ancora niente da ricordare'],
		'nocards.x': ['Create a deck with a few cards or take one from the library, then come back.', 'Lege ein Deck mit ein paar Karten an oder nimm eines aus der Bibliothek und komm dann wieder.', 'Crea un mazzo con qualche carta o prendine uno dalla biblioteca, poi torna qui.'],
		'library': ['Open the library', 'Zur Bibliothek', 'Apri la biblioteca'],
		'label': ['Everything you remember', 'Alles, was du noch weißt', 'Tutto quello che ricordi'],
		'ph': ['Just write: words, names, dates, in any order. Commas, lists or whole sentences all work.', 'Schreib einfach los: Wörter, Namen, Zahlen, in beliebiger Reihenfolge. Kommas, Listen oder ganze Sätze gehen alle.', 'Scrivi e basta: parole, nomi, date, in qualsiasi ordine. Vanno bene virgole, elenchi o frasi intere.'],
		'of': ['of {n}', 'von {n}', 'di {n}'],
		'aria': ['{x} of {n} cards are on your page', '{x} von {n} Karten stehen auf deinem Blatt', '{x} carte su {n} sono sul tuo foglio'],
		'private': ['What you write stays on this device.', 'Was du schreibst, bleibt auf diesem Gerät.', 'Quello che scrivi resta su questo dispositivo.'],
		'how': ['A card lights up when its term or short answer is on the page. Cards with only long sentences show as hollow rings: tick them yourself at the end.', 'Eine Karte leuchtet, wenn ihr Begriff oder ihre kurze Antwort auf dem Blatt steht. Karten mit nur langen Sätzen sind hohle Ringe: Die hakst du am Ende selbst ab.', 'Una carta si accende quando il suo termine o la risposta breve è sul foglio. Le carte con sole frasi lunghe sono anelli vuoti: le spunti tu alla fine.'],
		'spark': ['Give me a spark', 'Gib mir einen Anstoß', 'Dammi uno spunto'],
		'spark.say': ['One you have not written yet: {m}', 'Eine fehlt noch: {m}', 'Ne manca una: {m}'],
		'spark.none': ['No more sparks to give.', 'Keine weiteren Anstöße übrig.', 'Non ci sono altri spunti.'],
		'done': ['I am done', 'Ich bin fertig', 'Ho finito'],
		'clear': ['New page', 'Neues Blatt', 'Nuovo foglio'],
		'keep': ['Keep writing', 'Weiterschreiben', 'Continua a scrivere'],
		'found': ['On your page', 'Auf deinem Blatt', 'Sul tuo foglio'],
		'lit': ['Lit: {t}', 'Aufgeleuchtet: {t}', 'Accesa: {t}'],
		'dark': ['Still dark. Keep writing.', 'Noch dunkel. Schreib weiter.', 'Ancora spenta. Continua a scrivere.'],
		'cut': ['This deck is very large: the first {n} cards are on this page.', 'Dieses Deck ist sehr groß: Auf diesem Blatt liegen die ersten {n} Karten.', 'Questo mazzo è molto grande: su questo foglio ci sono le prime {n} carte.'],
		'res.big': ['{x} of {n} from memory', '{x} von {n} aus dem Kopf', '{x} su {n} a memoria'],
		'res.time': ['in {t}', 'in {t}', 'in {t}'],
		'res.exp': ['FSRS expected you to answer about {e} of them if asked card by card. Writing with nothing in front of you is harder, so some gap is normal.', 'FSRS hätte erwartet, dass du etwa {e} davon beantwortest, wenn man dich Karte für Karte fragt. Frei aufschreiben ist schwerer, ein Abstand ist also normal.', 'FSRS prevedeva che ne avresti sapute circa {e} se interrogato carta per carta. Scrivere senza niente davanti è più difficile, quindi un divario è normale.'],
		'res.noexp': ['You have not reviewed these cards yet, so there is no forecast to compare with.', 'Du hast diese Karten noch nicht wiederholt, es gibt also keine Prognose zum Vergleichen.', 'Non hai ancora ripassato queste carte, quindi non c’è una previsione con cui confrontarti.'],
		'res.self': ['Includes {n} you ticked yourself.', 'Darin {n}, die du selbst abgehakt hast.', 'Comprese {n} spuntate da te.'],
		'res.cmp': ['Since your page of {d}: {a} new, {b} missing this time.', 'Seit deinem Blatt vom {d}: {a} neu dazu, {b} fehlen diesmal.', 'Rispetto al foglio del {d}: {a} nuove, {b} mancano questa volta.'],
		'c.got': ['On your page', 'Auf deinem Blatt', 'Sul tuo foglio'],
		'c.surprise': ['Pleasant surprise', 'Positive Überraschung', 'Bella sorpresa'],
		'c.hint': ['With a spark', 'Mit Anstoß', 'Con uno spunto'],
		'c.blind': ['Blind spot', 'Blinder Fleck', 'Punto cieco'],
		'c.missed': ['Not written', 'Nicht geschrieben', 'Non scritta'],
		'l.blind': ['Blind spots', 'Blinde Flecken', 'Punti ciechi'],
		'l.blind.x': ['You would very likely know these when asked (90 % or more), but they did not come to you on their own.', 'Gefragt würdest du diese sehr wahrscheinlich wissen (90 % oder mehr), von allein sind sie dir aber nicht eingefallen.', 'Se interrogato le sapresti molto probabilmente (90 % o più), ma da sole non ti sono venute in mente.'],
		'l.missed': ['Also not on your page', 'Ebenfalls nicht auf dem Blatt', 'Anche queste non sono sul foglio'],
		'l.got': ['What you remembered', 'Was du gewusst hast', 'Quello che hai ricordato'],
		'tick': ['I did write it', 'Stand doch da', 'L’avevo scritta'],
		'untick': ['Undo', 'Zurücknehmen', 'Annulla'],
		'open': ['Open the card', 'Karte öffnen', 'Apri la carta'],
		'more': ['and {n} more', 'und {n} weitere', 'e altre {n}'],
		'chance': ['{p} today', '{p} heute', '{p} oggi'],
		'never': ['Never reviewed', 'Noch nie wiederholt', 'Mai ripassata'],
		'rescue1': ['Rescue 1 forgotten card', '1 vergessene Karte retten', 'Recupera 1 carta dimenticata'],
		'rescue': ['Rescue {n} forgotten cards', '{n} vergessene Karten retten', 'Recupera {n} carte dimenticate'],
		'rescue.t': ['Rescue {i} of {n}', 'Rettung {i} von {n}', 'Recupero {i} di {n}'],
		'rescue.note': ['Your rating counts as a normal review.', 'Deine Bewertung zählt als normale Wiederholung.', 'Il tuo voto vale come un ripasso normale.'],
		'rescue.done': ['Done: {n} cards reviewed and saved.', 'Geschafft: {n} Karten wiederholt und gespeichert.', 'Fatto: {n} carte ripassate e salvate.'],
		'rescue.fail': ['The rating could not be saved. Try again.', 'Die Bewertung konnte nicht gespeichert werden. Versuch es noch einmal.', 'Non è stato possibile salvare il voto. Riprova.'],
		'show': ['Show answer', 'Antwort zeigen', 'Mostra la risposta'],
		'stop': ['Stop', 'Abbrechen', 'Interrompi'],
		'r1': ['Again', 'Nochmal', 'Ancora'],
		'r2': ['Hard', 'Schwer', 'Difficile'],
		'r3': ['Good', 'Gut', 'Bene'],
		'r4': ['Easy', 'Leicht', 'Facile']
	};

	function li() { var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'de'; return l === 'en' ? 0 : l === 'it' ? 2 : 1; }
	function xt(k, v) {
		var r = TT[k];
		var s = r ? (r[li()] || r[1]) : k;
		if (v) { Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(String(v[x])); }); }
		return s;
	}

	/* ------------------------------------------------------------ pure helpers */

	var ENDINGS = ['s', 'es', 'n', 'en', 'e', 'er', 'ern', 'ed', 'd', 'ing'];
	var UMLAUT = { 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss' };

	/* "Müller", "Mueller", "è" and "e" are the same to someone writing from memory. */
	function fold(w) {
		return String(w).toLowerCase().normalize('NFC').replace(/[äöüß]/g, function (c) { return UMLAUT[c]; })
			.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
	}

	/* One typo: a letter changed, added, dropped, or two neighbours swapped. */
	function oneEdit(a, b) {
		if (Math.abs(a.length - b.length) > 1) { return false; }
		var i = 0;
		while (i < a.length && a[i] === b[i]) { i++; }
		if (a.length === b.length) {
			return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
		}
		return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
	}

	/* 2 = same word, 1 = close (common ending, or one typo in a long word), 0 = different. */
	function same(typed, term, typo) {
		if (typed === term) { return 2; }
		if (/\d/.test(typed + term)) { return 0; }
		var a = typed.length <= term.length ? typed : term, b = a === typed ? term : typed;
		if (a.length >= 4 && b.indexOf(a) === 0 && ENDINGS.indexOf(b.slice(a.length)) >= 0) { return 1; }
		if (a.length === b.length && a.length >= 5 && a.slice(0, -1) === b.slice(0, -1) && /[aeio]$/.test(a) && /[aeio]$/.test(b)) { return 1; }
		return typo && a.length >= 7 && oneEdit(a, b) ? 1 : 0;
	}

	/* Returns find(text): Map card id -> {at, near, term: as written} of the first place the card shows up. */
	function matcher(cards) {
		var byFirst = new Map(), vocab = new Set(), memo = new Map();
		cards.forEach(function (c) {
			c.terms.forEach(function (words) {
				var f = words.map(fold);
				f.forEach(function (w) { vocab.add(w); });
				if (!byFirst.has(f[0])) { byFirst.set(f[0], []); }
				byFirst.get(f[0]).push({ id: c.id, words: f, term: words.join(' ') });
			});
		});
		/* a word that exactly belongs to some card is never read as a typo of another one */
		function firsts(w) {
			var hit = memo.get(w);
			if (!hit) {
				hit = [];
				var typo = !vocab.has(w);
				byFirst.forEach(function (list, first) {
					var q = same(w, first, typo);
					if (q) { hit.push([first, q]); }
				});
				memo.set(w, hit);
			}
			return hit;
		}
		return function (text) {
			var src = String(text).normalize('NFC'), re = /[\p{L}\p{N}\p{M}]+/gu, t = [], m;
			while ((m = re.exec(src)) !== null) { t.push({ w: fold(m[0]), s: m.index, e: m.index + m[0].length }); }
			var found = new Map();
			for (var i = 0; i < t.length; i++) {
				var list = firsts(t[i].w);
				for (var k = 0; k < list.length; k++) {
					var terms = byFirst.get(list[k][0]);
					for (var n = 0; n < terms.length; n++) {
						var term = terms[n], q = list[k][1], j;
						for (j = 1; j < term.words.length && q; j++) {
							var next = t[i + j];
							/* the words of one term must stand in one phrase */
							if (!next || !/^[\s'’-]+$/.test(src.slice(t[i + j - 1].e, next.s))) { q = 0; break; }
							q = Math.min(q, same(next.w, term.words[j], !vocab.has(next.w)));
						}
						if (!q) { continue; }
						var old = found.get(term.id);
						if (!old) { found.set(term.id, { at: t[i].s, near: q === 1, term: src.slice(t[i].s, t[i + j - 1].e) }); }
						else if (old.near && q === 2) { old.near = false; }
					}
				}
			}
			return found;
		};
	}

	/* What became of every card once the page is finished. */
	function outcome(cards, found, ticked, hints) {
		var out = { got: 0, self: 0, n: cards.length, expected: 0, reviewed: 0, cat: {}, ids: [] };
		cards.forEach(function (c) {
			var written = found.has(c.id), has = written || !!ticked[c.id];
			if (c.recall !== null) { out.expected += c.recall; out.reviewed++; }
			var cat = has ? (hints[c.id] ? 'hint' : (c.recall === null || c.recall < 0.75 ? 'surprise' : 'got')) : (c.recall !== null && c.recall >= 0.9 ? 'blind' : 'missed');
			out.cat[c.id] = cat;
			if (cat === 'got' || cat === 'surprise') {
				out.got++;
				out.ids.push(c.id);
				if (!written) { out.self++; }
			}
		});
		out.expected = Math.round(out.expected);
		return out;
	}

	/* Forgotten cards to review now: blind spots, then the weakest reviewed ones, then new ones. */
	function rescueQueue(cards, cat) {
		var rank = function (c) { return cat[c.id] === 'blind' ? 0 : c.recall !== null ? 1 : 2; };
		return cards.filter(function (c) { return cat[c.id] === 'blind' || cat[c.id] === 'missed'; })
			.map(function (c, i) { return { c: c, i: i }; })
			.sort(function (a, b) { return rank(a.c) - rank(b.c) || (a.c.recall || 0) - (b.c.recall || 0) || a.i - b.i; })
			.slice(0, RESCUE).map(function (x) { return x.c; });
	}

	/* The card to hint at: the one the learner most likely still has somewhere. */
	function sparkCard(cards, found, hints) {
		var best = null;
		cards.forEach(function (c) {
			if (!c.terms.length || found.has(c.id) || hints[c.id]) { return; }
			if (!best || (c.recall === null ? -1 : c.recall) > (best.recall === null ? -1 : best.recall)) { best = c; }
		});
		return best;
	}
	function mask(words) {
		return words.map(function (w, i) {
			var a = Array.from(w);
			return (i === 0 ? a[0].toUpperCase() + ' ' : '') + a.slice(i === 0 ? 1 : 0).map(function () { return '·'; }).join(' ');
		}).join('  /  ').trim();
	}

	/* Positions in a 100 x 100 box: a ring for a small deck, a sunflower spiral around the count else. */
	function layout(n) {
		var round = function (v) { return Math.round(v * 100) / 100; };
		if (n <= 16) {
			return { r: n <= 8 ? 5 : 4.2, p: Array.from({ length: n }, function (x, i) { var a = i / n * 2 * Math.PI - Math.PI / 2; return [round(50 + 40 * Math.cos(a)), round(50 + 40 * Math.sin(a))]; }) };
		}
		var hole = Math.max(6, n * 0.3), step = 47 / Math.sqrt(hole + n);
		return {
			r: round(Math.min(3.4, step * 0.74)),
			p: Array.from({ length: n }, function (x, i) {
				var d = step * Math.sqrt(hole + i + 0.5), a = i * 2.399963 - Math.PI / 2;
				return [round(50 + d * Math.cos(a)), round(50 + d * Math.sin(a))];
			})
		};
	}

	/* ------------------------------------------------------------------ view */

	/* kept while the app is open, so that a look at a card does not lose the page */
	var memory = { deck: 0, pages: {} };

	function history() {
		try { return JSON.parse(window.localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
	}
	function remember(deck, ids) {
		var all = history();
		all[deck] = { at: Math.floor(Date.now() / 1000), ids: ids };
		Object.keys(all).sort(function (a, b) { return all[b].at - all[a].at; }).slice(30).forEach(function (k) { delete all[k]; });
		try { window.localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* storage blocked: no comparison next time */ }
	}
	function uuid() {
		var b = new Uint8Array(16);
		window.crypto.getRandomValues(b);
		return Array.prototype.map.call(b, function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('');
	}
	function clock(sec) { return Math.floor(sec / 60) + ':' + (sec % 60 < 10 ? '0' : '') + (sec % 60); }
	function pc(p) { return Math.round(p * 100) + ' %'; }
	function day(ts) { return new Date(ts * 1000).toLocaleDateString(['en-GB', 'de-DE', 'it-IT'][li()], { day: 'numeric', month: 'long' }); }

	function skyHtml(cards) {
		var l = layout(cards.length);
		return '<svg viewBox="0 0 100 100" role="img"><polyline class="rc-bp-thread" points=""/><g>' + cards.map(function (c, i) {
			var p = l.p[i];
			return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + l.r + '" data-id="' + Number(c.id) + '" class="rc-bp-dot' + (c.terms.length ? '' : ' is-self') + '"/>';
		}).join('') + '</g><g class="rc-bp-fx" data-r="' + l.r + '"></g></svg>';
	}

	function itemHtml(c, cat, data, ticked) {
		var missing = cat === 'blind' || cat === 'missed';
		return '<li class="rc-bp-item is-' + cat + '"><p class="rc-bp-q">' + esc(c.q) + '</p><p class="rc-bp-a">' + esc(c.a) + '</p>' +
			'<div class="rc-bp-meta"><span class="rc-bp-tag">' + esc(xt('c.' + cat)) + '</span><span>' + esc(c.recall === null ? xt('never') : xt('chance', { p: pc(c.recall) })) + '</span>' +
			(data.edit ? '<a href="#/deck/' + Number(data.deck) + '/edit?card=' + Number(c.id) + '">' + esc(xt('open')) + '</a>' : '') +
			(missing ? '<button type="button" data-tick="' + Number(c.id) + '">' + esc(xt('tick')) + '</button>' : ticked[c.id] ? '<button type="button" data-tick="' + Number(c.id) + '">' + esc(xt('untick')) + '</button>' : '') +
			'</div></li>';
	}

	function listHtml(kind, items, data, cat, ticked, open) {
		if (!items.length) { return ''; }
		return '<details class="rc-bp-list is-' + kind + '"' + (open ? ' open' : '') + ' data-list="' + kind + '"><summary><h2>' + esc(xt('l.' + kind)) + '</h2><span>' + items.length + '</span></summary>' +
			(kind === 'blind' ? '<p class="rc-bp-note">' + esc(xt('l.blind.x')) + '</p>' : '') +
			'<ul>' + items.slice(0, LIST).map(function (c) { return itemHtml(c, cat[c.id], data, ticked); }).join('') + '</ul>' +
			(items.length > LIST ? '<p class="rc-bp-note">' + esc(xt('more', { n: items.length - LIST })) + '</p>' : '') + '</details>';
	}

	function view(main, route, params, ctx) {
		var wanted = Number((route.query && route.query.deck) || 0) || memory.deck;
		var data = null, page = null, find = null, found = new Map(), byId = {}, before = null;
		var done = false, rescue = null, seq = 0, typing = 0, ticker = 0;

		main.innerHTML = '<div class="rc-bp"><header class="rc-bp-head"><div><h1>' + RC.icon('blank', 26) + '<span>' + esc(xt('title')) + '</span></h1>' +
			'<p>' + esc(xt('sub')) + '</p></div>' +
			'<label class="rc-bp-pick"><span>' + esc(xt('deck')) + '</span><select></select></label></header>' +
			'<div class="rc-bp-body"></div></div>';
		var sel = main.querySelector('select');
		var body = main.querySelector('.rc-bp-body');
		var $ = function (s) { return body.querySelector(s); };

		function empty() {
			body.innerHTML = '<section class="rc-bp-empty"><svg viewBox="0 0 120 90" aria-hidden="true"><rect x="30" y="6" width="60" height="78" rx="8"/><path d="M42 28h36M42 42h36M42 56h20"/></svg>' +
				'<h2>' + esc(xt('nocards.t')) + '</h2><p>' + esc(xt('nocards.x')) + '</p><a class="rc-btn rc-btn--primary" href="#/library">' + esc(xt('library')) + '</a></section>';
		}
		function failed() {
			main.removeAttribute('aria-busy');
			body.innerHTML = '<section class="rc-bp-empty" role="alert"><p>' + esc(xt('failed')) + '</p><button type="button" class="rc-btn" data-retry>' + esc(xt('retry')) + '</button></section>';
		}

		function load() {
			var mine = ++seq, deck = Number(sel.value) || 0;
			memory.deck = deck;
			body.innerHTML = '<p class="rc-bp-wait" role="status">' + esc(xt('loading')) + '</p>';
			main.setAttribute('aria-busy', 'true');
			return RC.api.get('/api/blank?deck=' + deck, { silent: true }).then(function (d) {
				if (!ctx.alive() || mine !== seq) { return; }
				main.removeAttribute('aria-busy');
				data = d;
				done = false;
				rescue = null;
				if (d.status !== 'ok') { empty(); return; }
				byId = {};
				d.cards.forEach(function (c) { byId[c.id] = c; });
				find = matcher(d.cards);
				page = memory.pages[deck] || (memory.pages[deck] = { text: '', ticked: {}, hints: {}, start: 0 });
				before = history()[deck] || null;
				found = new Map();
				paint();
			}).catch(function () {
				if (ctx.alive() && mine === seq) { failed(); }
			});
		}

		function paint() {
			body.innerHTML = '<div class="rc-bp-grid">' +
				'<section class="rc-bp-sky"><div class="rc-bp-field">' + skyHtml(data.cards) +
				'<div class="rc-bp-count" aria-hidden="true"><strong>0</strong><span>' + esc(xt('of', { n: data.cards.length })) + '</span></div></div>' +
				'<p class="rc-bp-peek" aria-live="polite">' + esc(data.title) + '</p></section>' +
				'<div class="rc-bp-side">' +
				'<section class="rc-bp-sheet"><label for="rc-bp-text">' + esc(xt('label')) + '</label>' +
				'<textarea id="rc-bp-text" rows="10" maxlength="' + MAX + '" spellcheck="false" autocomplete="off" autocorrect="off" placeholder="' + esc(xt('ph')) + '"></textarea>' +
				'<div class="rc-bp-status"><b data-n></b><span data-clock></span><span>' + esc(xt('private')) + '</span></div>' +
				'<ul class="rc-bp-chips" aria-label="' + esc(xt('found')) + '"></ul>' +
				'<p class="rc-bp-say" role="status"></p>' +
				'<div class="rc-bp-row"><button type="button" class="rc-btn rc-btn--primary" data-done>' + RC.icon('blank', 18) + '<span>' + esc(xt('done')) + '</span></button>' +
				'<button type="button" class="rc-btn" data-spark>' + RC.icon('spark', 18) + '<span>' + esc(xt('spark')) + '</span></button>' +
				'<button type="button" class="rc-btn" data-clear>' + esc(xt('clear')) + '</button></div></section>' +
				'<section class="rc-bp-result" hidden></section></div></div>' +
				'<div class="rc-bp-lists"></div>' +
				'<p class="rc-bp-foot">' + esc(xt('how')) + (data.cardsCut ? ' ' + esc(xt('cut', { n: data.cards.length })) : '') + '</p>';
			var area = $('textarea');
			area.value = page.text;
			area.addEventListener('input', function () {
				page.text = area.value;
				if (!page.start && area.value) { page.start = Date.now(); }
				window.clearTimeout(typing);
				typing = window.setTimeout(function () { if (ctx.alive()) { light(true); } }, 120);
			});
			light(false);
		}

		/* Colours, count, thread and chips follow the text; nothing is redrawn while typing. */
		function light(animate) {
			if (!page || !$('.rc-bp-field')) { return; }
			var old = found;
			found = find(page.text);
			var order = Array.from(found.keys()).sort(function (a, b) { return found.get(a).at - found.get(b).at; });
			var cat = done ? outcome(data.cards, found, page.ticked, page.hints).cat : null;
			var pos = {}, fx = $('.rc-bp-fx'), fresh = [];
			Array.prototype.forEach.call(body.querySelectorAll('.rc-bp-dot'), function (dot) {
				var id = Number(dot.getAttribute('data-id'));
				var on = found.has(id);
				pos[id] = dot.getAttribute('cx') + ',' + dot.getAttribute('cy');
				dot.setAttribute('class', 'rc-bp-dot' + (byId[id].terms.length ? '' : ' is-self') +
					(cat ? ' is-' + cat[id] : (on ? (page.hints[id] ? ' is-hint' : ' is-on') : page.hints[id] ? ' is-wanted' : '')));
				if (on && !old.has(id)) {
					fresh.push(id);
					if (animate && fresh.length <= 8) {
						var ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
						ring.setAttribute('cx', dot.getAttribute('cx'));
						ring.setAttribute('cy', dot.getAttribute('cy'));
						ring.setAttribute('r', fx.getAttribute('data-r'));
						ring.addEventListener('animationend', function () { ring.remove(); });
						fx.appendChild(ring);
					}
				}
			});
			$('.rc-bp-thread').setAttribute('points', order.map(function (id) { return pos[id]; }).join(' '));
			var n = done ? outcome(data.cards, found, page.ticked, page.hints).got : order.length;
			$('.rc-bp-count strong').textContent = n;
			$('.rc-bp-field svg').setAttribute('aria-label', xt('aria', { x: n, n: data.cards.length }));
			if (done) { return; }
			$('[data-n]').textContent = xt('aria', { x: n, n: data.cards.length });
			$('.rc-bp-chips').innerHTML = order.slice().reverse().slice(0, 12).map(function (id) {
				return '<li' + (page.hints[id] ? ' class="is-hint"' : '') + '>' + esc(found.get(id).term) + '</li>';
			}).join('') + (order.length > 12 ? '<li class="is-rest">+' + (order.length - 12) + '</li>' : '');
			if (animate && fresh.length) { $('.rc-bp-say').textContent = xt('lit', { t: fresh.map(function (id) { return found.get(id).term; }).slice(0, 4).join(', ') }); }
			$('[data-done]').disabled = !page.text.trim();
			tick();
		}

		function tick() {
			var el = $('[data-clock]');
			if (el) { el.textContent = page.start ? clock(Math.max(0, Math.round((Date.now() - page.start) / 1000))) : ''; }
		}

		/* ------------------------------------------------------------ result */

		function finish() {
			window.clearTimeout(typing);
			light(false);
			done = true;
			rescue = null;
			page.seconds = page.start ? Math.max(1, Math.round((Date.now() - page.start) / 1000)) : 0;
			summary();
			$('.rc-bp-sheet').hidden = true;
			var h = $('.rc-bp-result h2');
			h.focus({ preventScroll: true });
			if ($('.rc-bp-sky').getBoundingClientRect().top < 64 || window.innerWidth < 900) { $('.rc-bp-grid').scrollIntoView({ block: 'start' }); }
		}

		function summary() {
			var o = outcome(data.cards, found, page.ticked, page.hints);
			light(false);
			var cmp = '';
			if (before && before.ids) {
				var was = new Set(before.ids), is = new Set(o.ids);
				cmp = xt('res.cmp', { d: day(before.at), a: o.ids.filter(function (id) { return !was.has(id); }).length, b: before.ids.filter(function (id) { return byId[id] && !is.has(id); }).length });
			}
			remember(data.deck, o.ids);
			var queue = rescueQueue(data.cards, o.cat);
			var counts = { got: 0, surprise: 0, hint: 0, blind: 0, missed: 0 };
			data.cards.forEach(function (c) { counts[o.cat[c.id]]++; });
			var res = $('.rc-bp-result');
			res.hidden = false;
			res.innerHTML = '<h2 tabindex="-1">' + esc(xt('res.big', { x: o.got, n: o.n })) + '</h2>' +
				(page.seconds ? '<p class="rc-bp-sub">' + esc(xt('res.time', { t: clock(page.seconds) })) + '</p>' : '') +
				'<p>' + esc(o.reviewed ? xt('res.exp', { e: o.expected }) : xt('res.noexp')) + '</p>' +
				(o.self ? '<p class="rc-bp-sub">' + esc(xt('res.self', { n: o.self })) + '</p>' : '') +
				(cmp ? '<p class="rc-bp-cmp">' + esc(cmp) + '</p>' : '') +
				'<ul class="rc-bp-legend">' + ['got', 'surprise', 'hint', 'blind', 'missed'].filter(function (k) { return counts[k]; }).map(function (k) {
					return '<li class="is-' + k + '"><i aria-hidden="true"></i><span>' + esc(xt('c.' + k)) + '</span><b>' + counts[k] + '</b></li>';
				}).join('') + '</ul>' +
				'<div class="rc-bp-rescue"></div>' +
				'<div class="rc-bp-row rc-bp-actions">' + (queue.length ? '<button type="button" class="rc-btn rc-btn--primary" data-rescue>' + RC.icon('cards', 18) + '<span>' + esc(queue.length === 1 ? xt('rescue1') : xt('rescue', { n: queue.length })) + '</span></button>' : '') +
				'<button type="button" class="rc-btn" data-keep>' + esc(xt('keep')) + '</button><button type="button" class="rc-btn" data-clear>' + esc(xt('clear')) + '</button></div>';
			var open = {};
			Array.prototype.forEach.call(body.querySelectorAll('[data-list]'), function (d) { open[d.getAttribute('data-list')] = d.open; });
			var pick = function (kinds) { return data.cards.filter(function (c) { return kinds.indexOf(o.cat[c.id]) >= 0; }); };
			var blind = pick(['blind']);
			var list = function (kind, items, dflt) { return listHtml(kind, items, data, o.cat, page.ticked, open[kind] === undefined ? dflt : open[kind]); };
			$('.rc-bp-lists').innerHTML = list('blind', blind, true) + list('missed', pick(['missed']), !blind.length) + list('got', pick(['got', 'surprise', 'hint']), false);
		}

		function keep() {
			done = false;
			rescue = null;
			page.start = Date.now() - (page.seconds || 0) * 1000;
			$('.rc-bp-result').hidden = true;
			$('.rc-bp-lists').innerHTML = '';
			$('.rc-bp-sheet').hidden = false;
			light(false);
			$('textarea').focus({ preventScroll: true });
		}

		/* ------------------------------------------------------------ rescue */

		function ask() {
			var el = $('.rc-bp-rescue');
			var row = $('.rc-bp-actions');
			if (rescue.pos >= rescue.queue.length) {
				el.innerHTML = '<p class="rc-bp-cmp" tabindex="-1">' + esc(xt('rescue.done', { n: rescue.saved })) + '</p>';
				rescue = null;
				row.hidden = false;
				var again = row.querySelector('[data-rescue]');
				if (again) { again.remove(); }
				el.firstChild.focus({ preventScroll: true });
				return;
			}
			var c = rescue.queue[rescue.pos], started = Date.now();
			row.hidden = true;
			el.innerHTML = '<div class="rc-bp-card"><p class="rc-bp-sub">' + esc(xt('rescue.t', { i: rescue.pos + 1, n: rescue.queue.length })) + '</p>' +
				'<p class="rc-bp-q">' + esc(c.q) + '</p><p class="rc-bp-a" hidden>' + esc(c.a) + '</p>' +
				'<div class="rc-bp-row"><button type="button" class="rc-btn rc-btn--primary" data-show>' + esc(xt('show')) + '</button></div>' +
				'<div class="rc-bp-rate" hidden>' + [1, 2, 3, 4].map(function (r) { return '<button type="button" class="rc-btn is-r' + r + '" data-r="' + r + '">' + esc(xt('r' + r)) + '</button>'; }).join('') + '</div>' +
				'<p class="rc-bp-sub">' + esc(xt('rescue.note')) + '</p><p class="rc-bp-err" role="alert"></p><button type="button" class="rc-bp-link" data-stop>' + esc(xt('stop')) + '</button></div>';
			el.querySelector('[data-show]').focus({ preventScroll: true });
			el.querySelector('[data-show]').addEventListener('click', function () {
				this.parentNode.hidden = true;
				el.querySelector('.rc-bp-a').hidden = false;
				el.querySelector('.rc-bp-rate').hidden = false;
				el.querySelector('[data-r="3"]').focus({ preventScroll: true });
			});
			el.querySelector('[data-stop]').addEventListener('click', function () { rescue = null; el.innerHTML = ''; row.hidden = false; });
			Array.prototype.forEach.call(el.querySelectorAll('[data-r]'), function (b) {
				b.addEventListener('click', function () {
					var rates = el.querySelectorAll('[data-r]');
					Array.prototype.forEach.call(rates, function (x) { x.disabled = true; });
					RC.api.post('/api/review', { cardId: c.id, rating: Number(b.getAttribute('data-r')), elapsedMs: Math.min(3600000, Date.now() - started), clientId: uuid(), focus: 'card' }, { silent: true }).then(function () {
						if (!ctx.alive() || !rescue) { return; }
						rescue.saved++;
						rescue.pos++;
						ask();
					}).catch(function () {
						Array.prototype.forEach.call(rates, function (x) { x.disabled = false; });
						var err = el.querySelector('.rc-bp-err');
						if (err) { err.textContent = xt('rescue.fail'); }
					});
				});
			});
		}

		body.addEventListener('click', function (e) {
			var dot = e.target.getAttribute && e.target.getAttribute('data-id');
			if (dot && page) {
				var c = byId[Number(dot)];
				$('.rc-bp-peek').textContent = done || found.has(c.id) ? c.q + ' → ' + c.a : xt('dark');
				return;
			}
			var b = e.target.closest ? e.target.closest('button') : null;
			if (!b || b.disabled) { return; }
			if (b.hasAttribute('data-retry')) {
				load();
			} else if (b.hasAttribute('data-done')) {
				finish();
			} else if (b.hasAttribute('data-keep')) {
				keep();
			} else if (b.hasAttribute('data-clear')) {
				before = history()[data.deck] || null;
				page = memory.pages[data.deck] = { text: '', ticked: {}, hints: {}, start: 0 };
				done = false;
				rescue = null;
				found = new Map();
				paint();
				$('textarea').focus({ preventScroll: true });
			} else if (b.hasAttribute('data-spark')) {
				var s = sparkCard(data.cards, found, page.hints);
				if (s) { page.hints[s.id] = true; light(false); }
				$('.rc-bp-say').textContent = s ? xt('spark.say', { m: mask(s.terms[0]) }) : xt('spark.none');
				$('textarea').focus({ preventScroll: true });
			} else if (b.hasAttribute('data-tick')) {
				var id = Number(b.getAttribute('data-tick'));
				if (page.ticked[id]) { delete page.ticked[id]; } else { page.ticked[id] = true; }
				var y = window.scrollY;
				rescue = null;
				summary();
				window.scrollTo(0, y);
				var again = $('[data-tick="' + id + '"]');
				if (again) { again.focus({ preventScroll: true }); }
			} else if (b.hasAttribute('data-rescue')) {
				var o = outcome(data.cards, found, page.ticked, page.hints);
				rescue = { queue: rescueQueue(data.cards, o.cat), pos: 0, saved: 0 };
				ask();
			}
		});
		sel.addEventListener('change', load);
		ticker = window.setInterval(function () {
			if (!ctx.alive()) { window.clearInterval(ticker); window.clearTimeout(typing); return; }
			if (page && !done) { tick(); }
		}, 1000);

		return RC.api.get('/api/decks', { silent: true }).then(function (decks) {
			if (!ctx.alive()) { return; }
			var rows = (Array.isArray(decks) ? decks : (decks && decks.decks) || []).filter(function (x) { return x && !(x.deletedAt || x.deleted_at); });
			if (!rows.length) { sel.parentNode.hidden = true; empty(); return; }
			sel.innerHTML = rows.map(function (x) { return '<option value="' + Number(x.id) + '">' + esc(x.title || '') + '</option>'; }).join('');
			var full = rows.filter(function (x) { return Number(x.cardCount || x.cards || x.total || 0) > 0; })[0] || rows[0];
			sel.value = String(rows.some(function (x) { return Number(x.id) === wanted; }) ? wanted : full.id);
			return load();
		}).catch(function () {
			if (ctx.alive()) { failed(); }
		});
	}

	RC.blank = { view: view, TT: TT, _pure: { fold: fold, oneEdit: oneEdit, same: same, matcher: matcher, outcome: outcome, rescueQueue: rescueQueue, sparkCard: sparkCard, mask: mask, layout: layout, skyHtml: skyHtml, itemHtml: itemHtml } };
})();
