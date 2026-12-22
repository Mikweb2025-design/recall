/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — Deck Doctor ("Deck-Arzt" / "Dottore del mazzo"): a check-up of one deck.
 * Calls /api/doctor?deck=ID (the server-side analysis) and shows the health score,
 * leeches, duplicates, giveaways, overlong questions and unseen cards, each linking
 * straight to the card editor.
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.core || RC.doctor) {
		return;
	}
	var esc = RC.esc;
	var KEY = 'rc.doctor.v1';

	/* prettier-ignore */
	var TT = {
		'title': ['Deck Doctor', 'Deck-Arzt', 'Dottore del mazzo'],
		'sub': ['A quick check-up of one deck: cards that keep coming back, duplicates, questions that give the answer away and what you have not seen yet.', 'Ein kurzer Check-up eines Decks: Karten, die immer wiederkehren, Doppelte, Fragen, die die Antwort verraten, und was du noch nicht gesehen hast.', 'Un rapido controllo di un mazzo: carte che tornano sempre, doppioni, domande che rivelano la risposta e quelle che non hai ancora visto.'],
		'deck': ['Deck', 'Deck', 'Mazzo'],
		'loading': ['Examining the deck…', 'Untersuche das Deck…', 'Esamino il mazzo…'],
		'nodata': ['This deck has no cards yet. Add some cards first — then the doctor has something to look at.', 'Dieses Deck hat noch keine Karten. Füge zuerst Karten hinzu — dann hat der Arzt etwas zu sehen.', 'Questo mazzo non ha ancora carte. Aggiungine prima — poi il dottore avrà qualcosa da guardare.'],
		'invalid': ['Could not examine this deck. Try again or pick another one.', 'Dieses Deck konnte nicht untersucht werden. Versuche es erneut oder wähle ein anderes.', 'Non è stato possibile esaminare questo mazzo. Riprova o scegline un altro.'],
		'grade.great': ['In great shape', 'In guter Verfassung', 'In ottima forma'],
		'grade.good': ['Healthy, a few small things', 'Gesund, ein paar Kleinigkeiten', 'Sano, qualche piccola cosa'],
		'grade.fair': ['Worth a clean-up', 'Eine Aufräumaktion lohnt sich', 'Vale una ripulita'],
		'grade.poor': ['Needs attention', 'Braucht Aufmerksamkeit', 'Ha bisogno di attenzione'],
		'score': ['{n} / 100 health', '{n} / 100 Gesundheit', '{n} / 100 di salute'],
		'stat.active': ['active cards', 'aktive Karten', 'carte attive'],
		'stat.unseen': ['not seen yet', 'noch nicht gesehen', 'non ancora viste'],
		'stat.suspended': ['paused', 'pausiert', 'in pausa'],
		'editDeck': ['Open card editor', 'Karteneditor öffnen', 'Apri l’editor carte'],
		'review': ['Review now', 'Jetzt wiederholen', 'Ripassa ora'],
		'leeches.title': ['Leeches', 'Blutegel', 'Sanguisughe'],
		'leeches.desc': ['Cards that keep coming back. Rewrite them, split them, or add a hint.', 'Karten, die immer wiederkehren. Formuliere sie um, teile sie oder gib einen Hinweis.', 'Carte che tornano sempre. Riscrivile, spezzale o aggiungi un indizio.'],
		'leeches.none': ['No leeches. Nice.', 'Keine Blutegel. Schön.', 'Nessuna sanguisuga. Bene.'],
		'leeches.meta': ['{lapses} lapses · {reps} reviews', '{lapses} Fehler · {reps} Wiederholungen', '{lapses} errori · {reps} ripassi'],
		'dupes.title': ['Duplicates', 'Doppelte', 'Doppioni'],
		'dupes.desc': ['Same question more than once. Keep one.', 'Dieselbe Frage mehrfach. Behalte eine.', 'Stessa domanda più volte. Tienine una.'],
		'dupes.none': ['No duplicate questions.', 'Keine doppelten Fragen.', 'Nessuna domanda duplicata.'],
		'dupes.meta': ['{n} cards', '{n} Karten', '{n} carte'],
		'giveaways.title': ['Giveaways', 'Verrate-Karten', 'Rivelazioni'],
		'giveaways.desc': ['The answer repeats the question, so the card is too easy.', 'Die Antwort wiederholt die Frage — die Karte ist zu einfach.', 'La risposta ripete la domanda: la carta è troppo facile.'],
		'giveaways.none': ['No obvious giveaways.', 'Keine offensichtlichen Verräter.', 'Nessuna rivelazione ovvia.'],
		'long.title': ['Long questions', 'Lange Fragen', 'Domande lunghe'],
		'long.desc': ['More than 280 characters. Shorten, or split into several cards.', 'Mehr als 280 Zeichen. Kürze sie oder teile sie in mehrere Karten.', 'Più di 280 caratteri. Accorciale o dividile in più carte.'],
		'long.none': ['No overlong questions.', 'Keine überlangen Fragen.', 'Nessuna domanda troppo lunga.'],
		'long.meta': ['{n} characters', '{n} Zeichen', '{n} caratteri'],
		'untouched.title': ['Not seen yet', 'Noch nicht gesehen', 'Non ancora viste'],
		'untouched.desc': ['New cards that are still waiting for a first review.', 'Neue Karten, die noch auf den ersten Durchgang warten.', 'Carte nuove che aspettano ancora il primo ripasso.'],
		'untouched.none': ['Every card has been reviewed at least once.', 'Jede Karte wurde mindestens einmal wiederholt.', 'Ogni carta è stata ripassata almeno una volta.'],
		'more': ['+{n} more', '+{n} weitere', '+{n} altre'],
		'method': ['Checked on your own cards and review history only. Nothing leaves the server.', 'Geprüft nur mit deinen eigenen Karten und deinem Lernstand. Nichts verlässt den Server.', 'Controllato solo sulle tue carte e sulla tua cronologia. Niente lascia il server.']
	};
	function li() { var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'de'; return l === 'en' ? 0 : l === 'it' ? 2 : 1; }
	function xt(k, v) {
		var r = TT[k];
		var s = r ? (r[li()] || r[1]) : k;
		if (v) { Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(String(v[x])); }); }
		return s;
	}
	function num(n) { return RC.fmt && RC.fmt.number ? RC.fmt.number(n) : String(n); }
	function prefs() {
		try { return JSON.parse(window.localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
	}
	function savePrefs(p) {
		try { window.localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* ignore */ }
	}
	function todayStr() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

	/* Pure helpers, also usable headlessly via RC.doctor._pure. */
	function scoreDash(score, r) {
		var c = 2 * Math.PI * r;
		return { c: c.toFixed(1), dash: (c * Math.max(0, Math.min(1, (Number(score) || 0) / 100))).toFixed(1) };
	}
	function gradeOf(score) {
		var s = Number(score) || 0;
		return s >= 85 ? 'great' : s >= 70 ? 'good' : s >= 55 ? 'fair' : 'poor';
	}
	function rowCard(deckId, cardId, text) {
		return '<a class="rc-dr-row" href="#/deck/' + deckId + '/edit?card=' + (Number(cardId) || 0) + '">' +
			'<span class="rc-dr-row__txt">' + esc(text || '') + '</span>' +
			'<span class="rc-dr-row__go" aria-hidden="true">→</span></a>';
	}
	function section(id, iconEmoji, titleKey, descKey, count, rows, emptyKey, moreCount) {
		return '<section class="rc-dr-sec" aria-labelledby="rc-dr-' + id + '">' +
			'<header class="rc-dr-sec__head">' +
			'<h3 class="rc-dr-sec__title" id="rc-dr-' + id + '"><span aria-hidden="true">' + iconEmoji + '</span> ' + esc(xt(titleKey)) +
			(count > 0 ? ' <span class="rc-dr-badge">' + num(count) + '</span>' : '') + '</h3>' +
			'<p class="rc-sub">' + esc(xt(descKey)) + '</p></header>' +
			(count > 0 ? rows + (moreCount > 0 ? '<p class="rc-dr-more">' + esc(xt('more', { n: moreCount })) + '</p>' : '')
				: '<p class="rc-dr-ok">✓ ' + esc(xt(emptyKey)) + '</p>') +
			'</section>';
	}

	function renderResult(box, d) {
		if (!d || d.status === 'nodata') {
			box.innerHTML = '<p class="rc-sub">' + esc(xt('nodata')) + '</p>';
			return;
		}
		if (d.status !== 'ok') {
			box.innerHTML = '<p class="rc-sub">' + esc(xt('invalid')) + '</p>';
			return;
		}
		var grade = d.grade || gradeOf(d.score);
		var sd = scoreDash(d.score, 34);
		var deckId = Number(d.deckId) || 0;

		var leeches = (d.leeches || []).map(function (l) {
			return rowCard(deckId, l.id, l.front) +
				'<p class="rc-dr-meta">' + esc(xt('leeches.meta', { lapses: num(l.lapses), reps: num(l.reps) })) + (l.heavy ? ' · ⚠️' : '') + '</p>';
		}).join('');
		var dupes = (d.duplicates || []).map(function (g) {
			return rowCard(deckId, (g.ids && g.ids[0]) || 0, g.front) +
				'<p class="rc-dr-meta">' + esc(xt('dupes.meta', { n: num(g.count) })) + '</p>';
		}).join('');
		var giveaways = (d.giveaways || []).map(function (g) { return rowCard(deckId, g.id, g.front); }).join('');
		var long = (d.long || []).map(function (l) {
			return rowCard(deckId, l.id, l.front) + '<p class="rc-dr-meta">' + esc(xt('long.meta', { n: num(l.length) })) + '</p>';
		}).join('');

		box.innerHTML =
			'<div class="rc-dr-hero rc-dr-hero--' + grade + '">' +
				'<div class="rc-dr-ring" role="img" aria-label="' + esc(xt('score', { n: num(d.score) })) + '">' +
					'<svg viewBox="0 0 84 84" width="112" height="112" aria-hidden="true">' +
					'<circle class="rc-dr-ring__bg" cx="42" cy="42" r="34"></circle>' +
					'<circle class="rc-dr-ring__fg" cx="42" cy="42" r="34" stroke-dasharray="' + sd.dash + ' ' + sd.c + '"></circle></svg>' +
					'<strong>' + num(d.score) + '</strong>' +
				'</div>' +
				'<div class="rc-dr-hero__txt">' +
					'<h2 class="rc-dr-grade">' + esc(xt('grade.' + grade)) + '</h2>' +
					'<p class="rc-sub">' + esc(xt('score', { n: num(d.score) })) + ' · ' + esc(d.title || '') + '</p>' +
					'<div class="rc-dr-stats">' +
						'<span><b>' + num(d.active) + '</b> ' + esc(xt('stat.active')) + '</span>' +
						'<span><b>' + num(d.unseen) + '</b> ' + esc(xt('stat.unseen')) + '</span>' +
						(d.suspended ? '<span><b>' + num(d.suspended) + '</b> ' + esc(xt('stat.suspended')) + '</span>' : '') +
					'</div>' +
					'<p class="rc-dr-cta">' +
						(deckId ? '<a class="rc-btn" href="#/deck/' + deckId + '/edit">' + esc(xt('editDeck')) + '</a> ' : '') +
						(deckId ? '<a class="rc-btn rc-btn--primary" href="#/review/' + deckId + '">' + esc(xt('review')) + '</a>' : '') +
					'</p>' +
				'</div>' +
			'</div>' +
			section('leeches', '🩸', 'leeches.title', 'leeches.desc', d.leechCount || 0, leeches, 'leeches.none', Math.max(0, (d.leechCount || 0) - (d.leeches || []).length)) +
			section('dupes', '👯', 'dupes.title', 'dupes.desc', d.duplicateGroups || 0, dupes, 'dupes.none', Math.max(0, (d.duplicateGroups || 0) - (d.duplicates || []).length)) +
			section('giveaways', '🎁', 'giveaways.title', 'giveaways.desc', d.giveawayCount || 0, giveaways, 'giveaways.none', Math.max(0, (d.giveawayCount || 0) - (d.giveaways || []).length)) +
			section('long', '📏', 'long.title', 'long.desc', d.longCount || 0, long, 'long.none', Math.max(0, (d.longCount || 0) - (d.long || []).length)) +
			section('unseen', '🆕', 'untouched.title', 'untouched.desc', d.unseen || 0, '', 'untouched.none', 0) +
			'<p class="rc-sub rc-dr-method">' + esc(xt('method')) + '</p>';
	}

	function view(main, route, params, ctx) {
		var alive = function () { return !ctx || !ctx.alive || ctx.alive(); };
		var p = prefs();
		var qDeck = Number(route && route.query && route.query.deck) || 0;
		main.innerHTML =
			'<section class="rc-dr">' +
			'<header class="rc-dr-head"><h1 class="rc-h1">🩺 ' + esc(xt('title')) + '</h1><p class="rc-sub">' + esc(xt('sub')) + '</p></header>' +
			'<div class="rc-dr-controls">' +
				'<label>' + esc(xt('deck')) + ' <select id="rc-dr-deck" aria-label="' + esc(xt('deck')) + '"></select></label>' +
			'</div>' +
			'<div id="rc-dr-result" class="rc-dr-result" aria-live="polite"><p class="rc-sub">' + esc(xt('loading')) + '</p></div>' +
			'</section>';

		var sel = main.querySelector('#rc-dr-deck');
		var result = main.querySelector('#rc-dr-result');
		function load() {
			if (!alive()) { return; }
			var deckId = Number(sel.value || 0);
			if (!deckId) { result.innerHTML = '<p class="rc-sub">' + esc(xt('nodata')) + '</p>'; return; }
			result.innerHTML = '<p class="rc-sub">' + esc(xt('loading')) + '</p>';
			var deck = (RC.app && RC.app.state && RC.app.state.decks || []).filter(function (d) { return Number(d.id) === deckId; })[0];
			savePrefs({ deckId: deckId, title: deck ? deck.title : '' });
			RC.api.get('/api/doctor?deck=' + deckId, { silent: true })
				.then(function (d) { if (alive() && Number(sel.value) === deckId) { renderResult(result, d); } })
				.catch(function () { if (alive()) { result.innerHTML = '<p class="rc-sub">' + esc(xt('invalid')) + '</p>'; } });
		}
		function fillDecks(decks) {
			if (!alive()) { return; }
			var list = Array.isArray(decks) ? decks : (decks && decks.decks) || [];
			list = list.filter(function (d) { return d && !(d.deletedAt || d.deleted_at); });
			sel.innerHTML = list.map(function (d) {
				return '<option value="' + Number(d.id) + '">' + esc(d.title || '') + '</option>';
			}).join('');
			var want = qDeck || p.deckId || (list[0] && list[0].id) || 0;
			if (list.some(function (d) { return Number(d.id) === Number(want); })) { sel.value = String(want); }
			load();
		}
		var known = (RC.app && RC.app.state && RC.app.state.decks) || [];
		if (known.length) { fillDecks(known); }
		else { RC.api.get('/api/decks', { silent: true }).then(fillDecks).catch(function () { if (alive()) { load(); } }); }
		sel.addEventListener('change', load);
		/* mark today's access for tests/tools that inspect the timestamp helper */
		main.setAttribute('data-today', todayStr());
	}

	RC.doctor = { view: view, _pure: { scoreDash: scoreDash, gradeOf: gradeOf } };
})();
