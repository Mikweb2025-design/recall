/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — live quiz builder: pick cards from several of your decks, from the library
 * or type your own questions, then start the quiz for a class.
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.core || RC.liveBuilder) {
		return;
	}
	var esc = RC.esc;

	var TT = {
		'title': ['Build a live quiz', 'Live-Quiz zusammenstellen', 'Crea un quiz dal vivo'],
		'sub': ['Mix cards from your decks and the library, add your own questions, then start.', 'Karten aus deinen Decks und der Bibliothek mischen, eigene Fragen ergänzen, starten.', 'Mescola carte dai tuoi mazzi e dalla biblioteca, aggiungi domande tue e parti.'],
		'src': ['1 · Sources', '1 · Quellen', '1 · Fonti'],
		'mine': ['My decks', 'Meine Decks', 'I miei mazzi'],
		'lib': ['Library', 'Bibliothek', 'Biblioteca'],
		'search': ['Search…', 'Suchen …', 'Cerca…'],
		'add': ['Add', 'Hinzufügen', 'Aggiungi'],
		'added': ['Added', 'Hinzugefügt', 'Aggiunto'],
		'cards': ['{n} cards', '{n} Karten', '{n} carte'],
		'q': ['2 · Questions', '2 · Fragen', '2 · Domande'],
		'sel': ['{a} of {b} selected', '{a} von {b} ausgewählt', '{a} di {b} selezionate'],
		'all': ['All', 'Alle', 'Tutte'],
		'none': ['None', 'Keine', 'Nessuna'],
		'remove': ['Remove source', 'Quelle entfernen', 'Rimuovi fonte'],
		'empty': ['Pick a deck or a library deck on the left.', 'Wähle links ein Deck oder eine Vorlage aus der Bibliothek.', 'Scegli a sinistra un mazzo o un modello della biblioteca.'],
		'own': ['3 · Own questions', '3 · Eigene Fragen', '3 · Domande proprie'],
		'own.hint': ['One per line: question ; answer (also |, =, " - "). Used only in this quiz.', 'Eine pro Zeile: Frage ; Antwort (auch |, =, " - "). Nur für dieses Quiz.', 'Una per riga: domanda ; risposta (anche |, =, " - "). Solo per questo quiz.'],
		'own.count': ['{n} own questions', '{n} eigene Fragen', '{n} domande proprie'],
		'set': ['4 · Settings', '4 · Einstellungen', '4 · Impostazioni'],
		'n': ['Questions in the quiz', 'Fragen im Quiz', 'Domande nel quiz'],
		'sec': ['Seconds per question', 'Sekunden pro Frage', 'Secondi per domanda'],
		'order': ['Order', 'Reihenfolge', 'Ordine'],
		'order.random': ['Random', 'Zufällig', 'Casuale'],
		'order.fixed': ['As selected', 'Wie ausgewählt', 'Come selezionate'],
		'class': ['Class (only its members can join)', 'Klasse (nur Mitglieder können beitreten)', 'Classe (possono entrare solo i membri)'],
		'class.none': ['No class – anyone with the code', 'Keine Klasse – alle mit Code', 'Nessuna classe – chiunque abbia il codice'],
		'anon': ['Players use nicknames', 'Spieler nutzen Spitznamen', 'I giocatori usano soprannomi'],
		'start': ['Start live quiz', 'Live-Quiz starten', 'Avvia quiz dal vivo'],
		'need': ['At least 4 different answers are needed for the options.', 'Für die Antwortmöglichkeiten braucht es mindestens 4 verschiedene Antworten.', 'Servono almeno 4 risposte diverse per le opzioni.'],
		'summary': ['{n} questions · {s} s each · about {m} min', '{n} Fragen · je {s} s · etwa {m} Min.', '{n} domande · {s} s ciascuna · circa {m} min']
	};
	function li() { var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'de'; return l === 'en' ? 0 : l === 'it' ? 2 : 1; }
	function bt(k, v) {
		var r = TT[k]; var s = r ? (r[li()] || r[1]) : k;
		if (v) { Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(String(v[x])); }); }
		return s;
	}
	function plain(s) { return String(s == null ? '' : s).replace(/<[^>]+>/g, ' ').replace(/[*_`#>]+/g, '').replace(/\s+/g, ' ').trim(); }
	function parseOwn(text) {
		return String(text || '').split('\n').map(function (l) {
			l = l.trim();
			var m = l.match(/\s*(;|\||\t| = | - | – )\s*/);
			if (!m) { return null; }
			var q = l.slice(0, m.index).trim(), a = l.slice(m.index + m[0].length).trim();
			return q && a ? { q: q, a: a } : null;
		}).filter(Boolean);
	}

	function view(main, route) {
		main.removeAttribute('aria-busy');
		var q0 = (route && route.query) || {};
		var classId = Number(q0['class'] || 0);
		var S = { sources: [], selected: {}, classes: [], decks: [], tab: 'mine' };
		main.innerHTML = '<div class="rc-skeleton-hero"></div>';
		return Promise.all([
			RC.api.get('/api/decks', { silent: true }).catch(function () { return []; }),
			RC.api.get('/api/classes', { silent: true }).catch(function () { return { classes: [] }; }),
			classId ? RC.api.get('/api/classes/' + classId, { silent: true }).catch(function () { return null; }) : Promise.resolve(null)
		]).then(function (r) {
			S.decks = (Array.isArray(r[0]) ? r[0] : (r[0] && r[0].decks) || []).filter(function (d) { return (d.cards || 0) > 0; });
			S.classes = (r[1] && r[1].classes) || [];
			var cls = r[2];
			render(main, S, classId);
			if (cls && cls.deckList) {
				return Promise.all(cls.deckList.map(function (d) { return addDeck(S, d); })).then(function () { draw(main, S); });
			}
			return null;
		});
	}

	function addDeck(S, d) {
		var key = 'd' + d.id;
		if (S.sources.some(function (x) { return x.key === key; })) { return Promise.resolve(); }
		return RC.api.get('/api/decks/' + d.id + '/cards?perPage=200', { silent: true }).then(function (res) {
			var rows = (res && res.cards) || (Array.isArray(res) ? res : []);
			var cards = rows.filter(function (c) { return c.back != null && plain(c.back) && plain(c.front); }).map(function (c) { return { key: key + ':' + c.id, cardId: c.id, deckId: d.id, q: plain(c.front), a: plain(c.back) }; });
			S.sources.push({ key: key, kind: 'deck', id: d.id, title: d.title, color: d.color, cards: cards });
			cards.forEach(function (c) { S.selected[c.key] = true; });
		});
	}
	function addLib(S, t) {
		var key = 'l' + t.id;
		if (S.sources.some(function (x) { return x.key === key; })) { return; }
		var cards = t.cards.map(function (c, i) { return { key: key + ':' + i, q: plain(c.front), a: plain(c.back) }; });
		S.sources.push({ key: key, kind: 'lib', id: t.id, title: t.title, color: RC.school ? RC.school.subjectColor(t.subject) : '#0d9488', cards: cards });
		cards.forEach(function (c) { S.selected[c.key] = true; });
	}

	function render(main, S, classId) {
		var SC = RC.school;
		main.innerHTML =
			'<div class="rc-page-head"><a class="rc-back" href="#/classes">' + RC.icon('back', 18) + '<span>' + esc(RC.classes ? RC.classes.t('back') : 'Back') + '</span></a><div class="rc-page-head__row"><div class="rc-page-head__text"><p class="rc-eyebrow">⚡ Live-Quiz</p><h1 class="rc-h1">' + esc(bt('title')) + '</h1><p class="rc-sub">' + esc(bt('sub')) + '</p></div></div></div>' +
			'<div class="rc-lb">' +
			'<section class="rc-panel rc-panel--glass rc-lb__src"><div class="rc-panel__head"><h2 class="rc-panel__title">' + esc(bt('src')) + '</h2></div>' +
			'<div class="rc-segmented rc-lb__tabs"><button type="button" class="rc-segmented__btn" data-tab="mine" aria-pressed="true">📚 ' + esc(bt('mine')) + '</button><button type="button" class="rc-segmented__btn" data-tab="lib" aria-pressed="false">✨ ' + esc(bt('lib')) + '</button></div>' +
			'<div data-pane="mine"><input class="rc-input" id="rc-lb-ds" placeholder="' + esc(bt('search')) + '"><div id="rc-lb-decks" class="rc-lb__list"></div></div>' +
			'<div data-pane="lib" hidden><form id="rc-lb-libf">' + (SC ? SC.cascade({}, 'rc-lb').html : '') + '</form><input class="rc-input" id="rc-lb-ls" placeholder="' + esc(bt('search')) + '"><div id="rc-lb-lib" class="rc-lb__list"></div></div>' +
			'</section>' +
			'<div class="rc-lb__right">' +
			'<section class="rc-panel rc-panel--glass"><div class="rc-panel__head"><h2 class="rc-panel__title">' + esc(bt('q')) + '</h2><span class="rc-count" id="rc-lb-count"></span></div>' +
			'<div class="rc-lb__tools"><input class="rc-input" id="rc-lb-cs" placeholder="' + esc(bt('search')) + '"><button type="button" class="rc-btn rc-btn--sm" data-all="1">' + esc(bt('all')) + '</button><button type="button" class="rc-btn rc-btn--sm" data-all="0">' + esc(bt('none')) + '</button></div>' +
			'<div id="rc-lb-cards" class="rc-lb__cards"></div></section>' +
			'<section class="rc-panel rc-panel--glass"><div class="rc-panel__head"><h2 class="rc-panel__title">' + esc(bt('own')) + '</h2><span class="rc-count" id="rc-lb-owncount"></span></div><p class="rc-field__hint">' + esc(bt('own.hint')) + '</p><textarea class="rc-textarea" id="rc-lb-own" rows="4" placeholder="Wie viele Bundesländer hat Deutschland? ; 16"></textarea></section>' +
			'<section class="rc-panel rc-panel--glass"><div class="rc-panel__head"><h2 class="rc-panel__title">' + esc(bt('set')) + '</h2></div>' +
			'<div class="rc-form__grid">' +
			'<div class="rc-field"><label class="rc-field__label" for="rc-lb-n">' + esc(bt('n')) + ' · <b id="rc-lb-nv">10</b></label><input type="range" id="rc-lb-n" min="1" max="50" value="10"></div>' +
			'<div class="rc-field"><label class="rc-field__label" for="rc-lb-sec">' + esc(bt('sec')) + '</label><select class="rc-select" id="rc-lb-sec">' + [10, 15, 20, 30, 45, 60, 90].map(function (n) { return '<option' + (n === 20 ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></div>' +
			'<div class="rc-field"><label class="rc-field__label" for="rc-lb-ord">' + esc(bt('order')) + '</label><select class="rc-select" id="rc-lb-ord"><option value="random">' + esc(bt('order.random')) + '</option><option value="fixed">' + esc(bt('order.fixed')) + '</option></select></div>' +
			'<div class="rc-field"><label class="rc-field__label" for="rc-lb-cls">' + esc(bt('class')) + '</label><select class="rc-select" id="rc-lb-cls"><option value="0">' + esc(bt('class.none')) + '</option>' + S.classes.map(function (c) { return '<option value="' + c.id + '"' + (c.id === classId ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></div>' +
			'</div><label class="rc-check"><input type="checkbox" id="rc-lb-anon"><span>' + esc(bt('anon')) + '</span></label>' +
			'<p class="rc-muted" id="rc-lb-sum"></p><p class="rc-form__error" id="rc-lb-err" role="alert" hidden></p>' +
			'<div class="rc-form__actions"><button type="button" class="rc-btn rc-btn--primary rc-btn--lg rc-btn--glow" id="rc-lb-go">🚀 ' + esc(bt('start')) + '</button></div></section>' +
			'</div></div>';

		Array.prototype.forEach.call(main.querySelectorAll('[data-tab]'), function (b) {
			b.addEventListener('click', function () {
				S.tab = b.getAttribute('data-tab');
				Array.prototype.forEach.call(main.querySelectorAll('[data-tab]'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
				main.querySelector('[data-pane="mine"]').hidden = S.tab !== 'mine';
				main.querySelector('[data-pane="lib"]').hidden = S.tab !== 'lib';
				drawSources(main, S);
			});
		});
		['rc-lb-ds', 'rc-lb-ls'].forEach(function (id) { main.querySelector('#' + id).addEventListener('input', function () { drawSources(main, S); }); });
		if (SC) { SC.cascade({}, 'rc-lb').bind(main.querySelector('#rc-lb-libf'), function () { drawSources(main, S); }); }
		main.querySelector('#rc-lb-cs').addEventListener('input', function () { drawCards(main, S); });
		main.querySelector('#rc-lb-own').addEventListener('input', function () { drawCount(main, S); });
		main.querySelector('#rc-lb-sec').addEventListener('change', function () { drawCount(main, S); });
		Array.prototype.forEach.call(main.querySelectorAll('[data-all]'), function (b) {
			b.addEventListener('click', function () {
				var on = b.getAttribute('data-all') === '1';
				visibleCards(main, S).forEach(function (c) { S.selected[c.key] = on; });
				drawCards(main, S);
			});
		});
		main.querySelector('#rc-lb-go').addEventListener('click', function () { start(main, S); });
		draw(main, S);
	}

	function draw(main, S) { drawSources(main, S); drawCards(main, S); }

	function drawSources(main, S) {
		var has = function (key) { return S.sources.some(function (x) { return x.key === key; }); };
		if (S.tab === 'mine') {
			var q = main.querySelector('#rc-lb-ds').value.trim().toLowerCase();
			var list = S.decks.filter(function (d) { return !q || String(d.title).toLowerCase().indexOf(q) >= 0; });
			main.querySelector('#rc-lb-decks').innerHTML = list.map(function (d) {
				var on = has('d' + d.id);
				return '<div class="rc-lb__item' + (on ? ' is-on' : '') + '" style="--cc:' + esc(d.color || '#0d9488') + '"><span><b>' + esc(d.title) + '</b><small>' + esc(bt('cards', { n: d.cards })) + '</small></span><button type="button" class="rc-btn rc-btn--sm" data-deck="' + d.id + '"' + (on ? ' disabled' : '') + '>' + esc(on ? bt('added') : bt('add')) + '</button></div>';
			}).join('');
			Array.prototype.forEach.call(main.querySelectorAll('[data-deck]'), function (b) {
				b.addEventListener('click', function () {
					b.disabled = true;
					var d = S.decks.filter(function (x) { return x.id === Number(b.getAttribute('data-deck')); })[0];
					addDeck(S, d).then(function () { if (RC.fun) { RC.fun.sound('pop'); } draw(main, S); });
				});
			});
		} else if (RC.templates) {
			var f = main.querySelector('#rc-lb-libf');
			var t = f.elements.schoolType ? f.elements.schoolType.value : '', g = f.elements.grade ? f.elements.grade.value : '', sj = f.elements.subject ? f.elements.subject.value : '';
			var lq = main.querySelector('#rc-lb-ls').value.trim().toLowerCase();
			var libs = RC.templates.list.filter(function (x) { return RC.templates.fits(x, t, g, sj) && (!lq || x.title.toLowerCase().indexOf(lq) >= 0); }).slice(0, 60);
			main.querySelector('#rc-lb-lib').innerHTML = libs.map(function (x) {
				var on = has('l' + x.id);
				var SC = RC.school;
				return '<div class="rc-lb__item' + (on ? ' is-on' : '') + '" style="--cc:' + (SC ? SC.subjectColor(x.subject) : '#0d9488') + '"><span><b>' + (SC ? SC.subjectEmoji(x.subject) + ' ' : '') + esc(x.title) + '</b><small>' + esc(RC.templates.stageLabel(x.stage)) + ' · ' + esc(bt('cards', { n: x.cards.length })) + '</small></span><button type="button" class="rc-btn rc-btn--sm" data-lib="' + esc(x.id) + '"' + (on ? ' disabled' : '') + '>' + esc(on ? bt('added') : bt('add')) + '</button></div>';
			}).join('');
			Array.prototype.forEach.call(main.querySelectorAll('[data-lib]'), function (b) {
				b.addEventListener('click', function () {
					addLib(S, RC.templates.get(b.getAttribute('data-lib')));
					if (RC.fun) { RC.fun.sound('pop'); }
					draw(main, S);
				});
			});
		}
	}

	function visibleCards(main, S) {
		var q = main.querySelector('#rc-lb-cs').value.trim().toLowerCase();
		var out = [];
		S.sources.forEach(function (s) { s.cards.forEach(function (c) { if (!q || (c.q + ' ' + c.a).toLowerCase().indexOf(q) >= 0) { out.push(c); } }); });
		return out;
	}

	function drawCards(main, S) {
		var host = main.querySelector('#rc-lb-cards');
		if (!S.sources.length) { host.innerHTML = '<p class="rc-muted">' + esc(bt('empty')) + '</p>'; drawCount(main, S); return; }
		var q = main.querySelector('#rc-lb-cs').value.trim().toLowerCase();
		host.innerHTML = S.sources.map(function (s) {
			var cards = s.cards.filter(function (c) { return !q || (c.q + ' ' + c.a).toLowerCase().indexOf(q) >= 0; });
			var on = s.cards.filter(function (c) { return S.selected[c.key]; }).length;
			return '<div class="rc-lb__group" style="--cc:' + esc(s.color || '#0d9488') + '"><div class="rc-lb__ghead"><b>' + (s.kind === 'lib' ? '✨ ' : '📚 ') + esc(s.title) + '</b><span>' + on + '/' + s.cards.length + '</span><button type="button" class="rc-iconbtn" data-rm="' + esc(s.key) + '" aria-label="' + esc(bt('remove')) + '">×</button></div>' +
				cards.map(function (c) { return '<label class="rc-lb__card"><input type="checkbox" data-k="' + esc(c.key) + '"' + (S.selected[c.key] ? ' checked' : '') + '><span><b>' + esc(c.q) + '</b><small>' + esc(c.a) + '</small></span></label>'; }).join('') + '</div>';
		}).join('');
		Array.prototype.forEach.call(host.querySelectorAll('[data-k]'), function (i) {
			i.addEventListener('change', function () { S.selected[i.getAttribute('data-k')] = i.checked; drawCount(main, S); });
		});
		Array.prototype.forEach.call(host.querySelectorAll('[data-rm]'), function (b) {
			b.addEventListener('click', function () {
				var key = b.getAttribute('data-rm');
				S.sources = S.sources.filter(function (s) { return s.key !== key; });
				draw(main, S);
			});
		});
		drawCount(main, S);
	}

	function picked(S) {
		var deckIds = {}, cardIds = [], custom = [];
		S.sources.forEach(function (s) {
			s.cards.forEach(function (c) {
				if (!S.selected[c.key]) { return; }
				if (s.kind === 'deck') { deckIds[s.id] = 1; cardIds.push(c.cardId); } else { custom.push({ q: c.q, a: c.a }); }
			});
		});
		return { deckIds: Object.keys(deckIds).map(Number), cardIds: cardIds, custom: custom };
	}

	function drawCount(main, S) {
		var p = picked(S);
		var own = parseOwn(main.querySelector('#rc-lb-own').value);
		var total = p.cardIds.length + p.custom.length + own.length;
		var all = S.sources.reduce(function (a, s) { return a + s.cards.length; }, 0);
		main.querySelector('#rc-lb-count').textContent = bt('sel', { a: p.cardIds.length + p.custom.length, b: all });
		main.querySelector('#rc-lb-owncount').textContent = own.length ? bt('own.count', { n: own.length }) : '';
		var range = main.querySelector('#rc-lb-n');
		var max = Math.max(1, Math.min(50, total));
		range.max = String(max);
		if (Number(range.value) > max || range._auto !== false) { range.value = String(Math.min(max, Math.max(1, Math.min(10, total)))); }
		range.oninput = function () { range._auto = false; drawCount(main, S); };
		main.querySelector('#rc-lb-nv').textContent = range.value;
		var sec = Number(main.querySelector('#rc-lb-sec').value);
		var n = Number(range.value);
		main.querySelector('#rc-lb-sum').textContent = total ? bt('summary', { n: n, s: sec, m: Math.max(1, Math.round(n * (sec + 8) / 60)) }) : '';
		main.querySelector('#rc-lb-go').disabled = total < 1;
	}

	function start(main, S) {
		var p = picked(S);
		p.custom = p.custom.concat(parseOwn(main.querySelector('#rc-lb-own').value));
		var err = main.querySelector('#rc-lb-err');
		var answers = {};
		S.sources.forEach(function (s) { s.cards.forEach(function (c) { answers[c.a.toLowerCase()] = 1; }); });
		p.custom.forEach(function (c) { answers[String(c.a).toLowerCase()] = 1; });
		if (Object.keys(answers).length < 4) { err.textContent = bt('need'); err.hidden = false; return; }
		err.hidden = true;
		var btn = main.querySelector('#rc-lb-go');
		btn.disabled = true;
		var cls = Number(main.querySelector('#rc-lb-cls').value) || 0;
		RC.api.post('/api/live', {
			deckIds: p.deckIds, cardIds: p.cardIds, custom: p.custom, classId: cls || null,
			questions: Number(main.querySelector('#rc-lb-n').value), seconds: Number(main.querySelector('#rc-lb-sec').value),
			order: main.querySelector('#rc-lb-ord').value, anonymous: main.querySelector('#rc-lb-anon').checked
		}, { silent: true }).then(function (r) {
			if (RC.fun) { RC.fun.sound('win'); }
			window.location.hash = '#/live/host/' + r.code;
		}).catch(function (e) {
			btn.disabled = false;
			err.textContent = e && e.code === 'not_enough_cards' ? bt('need') : ((e && e.message) || 'Error');
			err.hidden = false;
		});
	}

	RC.liveBuilder = { view: view, t: bt };
})();
