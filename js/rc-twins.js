/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — Twin Cards ("Zwillingskarten" / "Carte gemelle").
 * GET /api/twins returns families of cards that look alike. This view puts them side by side with
 * the differing letters lit and runs a duel: which answer belongs to this question? The duel is
 * multiple choice, so it never changes the review schedule. All text enters the DOM escaped.
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.core || RC.twins) {
		return;
	}
	var esc = RC.esc;

	/* prettier-ignore */
	var TT = {
		'title': ['Twin Cards', 'Zwillingskarten', 'Carte gemelle'],
		'sub': ['Cards that look almost the same are the ones you mix up in a test. Put them side by side and learn to tell them apart.', 'Karten, die fast gleich aussehen, verwechselt man in der Prüfung. Sieh sie nebeneinander und lerne, sie zu unterscheiden.', 'Le carte quasi uguali sono quelle che si confondono nella verifica. Mettile una accanto all’altra e impara a distinguerle.'],
		'deck': ['Deck', 'Deck', 'Mazzo'],
		'alldecks': ['All decks', 'Alle Decks', 'Tutti i mazzi'],
		'loading': ['Comparing your cards…', 'Deine Karten werden verglichen …', 'Sto confrontando le tue carte…'],
		'failed': ['That did not work. Please try again.', 'Das hat nicht geklappt. Bitte versuche es noch einmal.', 'Non ha funzionato. Riprova.'],
		'retry': ['Try again', 'Noch einmal', 'Riprova'],
		'alike.a': ['Look-alike answers', 'Ähnliche Antworten', 'Risposte simili'],
		'alike.q': ['Look-alike questions', 'Ähnliche Fragen', 'Domande simili'],
		's.tripping': ['Has tripped you', 'Hat dich schon erwischt', 'Ti ha già fregato'],
		's.studied': ['Learned, watch out', 'Gelernt, aber Vorsicht', 'Imparate, ma attenzione'],
		's.ahead': ['Still ahead of you', 'Liegt noch vor dir', 'Ancora da imparare'],
		'q': ['Question', 'Frage', 'Domanda'],
		'a': ['Answer', 'Antwort', 'Risposta'],
		'recall': ['{p} chance you know it today', '{p} Chance, dass du es heute weißt', '{p} di probabilità che oggi la sappia'],
		'never': ['Never reviewed', 'Noch nie wiederholt', 'Mai ripassata'],
		'lapse1': ['forgotten once', 'einmal vergessen', 'dimenticata una volta'],
		'lapses': ['forgotten {n} times', '{n}-mal vergessen', 'dimenticata {n} volte'],
		'review': ['Review this card', 'Diese Karte wiederholen', 'Ripassa questa carta'],
		'open': ['Open the card', 'Karte öffnen', 'Apri la carta'],
		'duel': ['Start the duel', 'Duell starten', 'Inizia il duello'],
		'duelnote': ['{n} quick rounds. A duel is multiple choice, so your review schedule stays as it is.', '{n} kurze Runden. Ein Duell ist eine Auswahlfrage, dein Lernplan bleibt deshalb unverändert.', '{n} turni veloci. Il duello è a scelta multipla, quindi il piano di ripasso non cambia.'],
		'round': ['Round {i} of {n}', 'Runde {i} von {n}', 'Turno {i} di {n}'],
		'which': ['Which answer belongs to this question?', 'Welche Antwort gehört zu dieser Frage?', 'Quale risposta va con questa domanda?'],
		'right': ['Right.', 'Richtig.', 'Giusto.'],
		'wrong': ['Mixed up. “{a}” is the answer to: {q}', 'Verwechselt. „{a}“ ist die Antwort auf: {q}', 'Scambiate. «{a}» è la risposta a: {q}'],
		'next': ['Next', 'Weiter', 'Avanti'],
		'result': ['See the result', 'Ergebnis ansehen', 'Vedi il risultato'],
		'back': ['Back to the cards', 'Zurück zu den Karten', 'Torna alle carte'],
		'again': ['Once more', 'Noch einmal', 'Ancora una volta'],
		'score': ['{x} of {n} right', '{x} von {n} richtig', '{x} su {n} giuste'],
		'perfect': ['You told them apart every time. Try again tomorrow to be sure.', 'Du hast sie jedes Mal auseinandergehalten. Versuch es morgen noch einmal, um sicherzugehen.', 'Le hai distinte ogni volta. Riprova domani per esserne sicuro.'],
		'mixed': ['Look at the lit letters once more, then play again.', 'Sieh dir die leuchtenden Buchstaben noch einmal an und spiele dann erneut.', 'Guarda di nuovo le lettere illuminate, poi rigioca.'],
		'sky': ['All twin families', 'Alle Zwillingsgruppen', 'Tutte le famiglie di gemelle'],
		'sum1': ['1 family in {c} cards', '1 Gruppe in {c} Karten', '1 famiglia in {c} carte'],
		'sum': ['{n} families in {c} cards', '{n} Gruppen in {c} Karten', '{n} famiglie in {c} carte'],
		'trip': ['{n} already tripped you', '{n} haben dich schon erwischt', '{n} ti hanno già fregato'],
		'trip1': ['1 already tripped you', '1 hat dich schon erwischt', '1 ti ha già fregato'],
		'shown': ['The first {n} are shown: pick one deck to narrow it down.', 'Die ersten {n} werden angezeigt: Wähle ein Deck, um einzugrenzen.', 'Sono mostrate le prime {n}: scegli un mazzo per restringere.'],
		'cardscut': ['You have very many cards: only the first {c} were compared. Pick one deck to search all of it.', 'Du hast sehr viele Karten: Nur die ersten {c} wurden verglichen. Wähle ein Deck, um es vollständig zu durchsuchen.', 'Hai moltissime carte: sono state confrontate solo le prime {c}. Scegli un mazzo per cercarlo per intero.'],
		'how': ['Found by spelling inside each deck: similar words and near-identical numbers. Cards that only mean something similar are not detected. “Forgotten” counts your own reviews, not which card you confused it with.', 'Gefunden wird nach Schreibweise innerhalb eines Decks: ähnliche Wörter und fast gleiche Zahlen. Karten, die nur Ähnliches bedeuten, werden nicht erkannt. „Vergessen“ zählt deine eigenen Wiederholungen, nicht, womit du die Karte verwechselt hast.', 'La ricerca guarda la grafia dentro ogni mazzo: parole simili e numeri quasi uguali. Le carte che hanno solo un significato vicino non vengono rilevate. «Dimenticata» conta i tuoi ripassi, non con quale carta l’hai confusa.'],
		'nocards.t': ['No cards to compare yet', 'Noch keine Karten zum Vergleichen', 'Ancora nessuna carta da confrontare'],
		'nocards.x': ['Create a deck or take one from the library, then come back.', 'Lege ein Deck an oder nimm eines aus der Bibliothek und komm dann wieder.', 'Crea un mazzo o prendine uno dalla biblioteca, poi torna qui.'],
		'none.t': ['No twins here', 'Keine Zwillinge hier', 'Nessuna gemella qui'],
		'none.x': ['{c} cards compared: none of them looks like another one closely enough to be mixed up.', '{c} Karten verglichen: Keine sieht einer anderen so ähnlich, dass man sie verwechseln würde.', '{c} carte confrontate: nessuna somiglia a un’altra tanto da confonderle.'],
		'library': ['Open the library', 'Zur Bibliothek', 'Apri la biblioteca']
	};

	function li() { var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'de'; return l === 'en' ? 0 : l === 'it' ? 2 : 1; }
	function xt(k, v) {
		var r = TT[k];
		var s = r ? (r[li()] || r[1]) : k;
		if (v) { Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(String(v[x])); }); }
		return s;
	}

	/* ------------------------------------------------------------ pure helpers */

	/* Which letters of `word` are not in the longest common subsequence with `other`, and where
	   `other` has something extra (gap[i] = before letter i). */
	function diff(word, other) {
		var a = Array.from(word), b = Array.from(other), L = [], i, j;
		var low = function (c) { return c.toLowerCase(); };
		for (i = a.length; i >= 0; i--) {
			L[i] = [];
			for (j = b.length; j >= 0; j--) {
				L[i][j] = i === a.length || j === b.length ? 0 : low(a[i]) === low(b[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
			}
		}
		var hot = a.map(function () { return false; }), gap = [];
		i = 0; j = 0;
		var missed = false, extra = false;
		while (i < a.length || j < b.length) {
			if (i < a.length && j < b.length && low(a[i]) === low(b[j])) {
				if (extra && !missed) { gap[i] = true; }
				missed = extra = false; i++; j++;
			} else if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) {
				hot[i] = true; missed = true; i++;
			} else { extra = true; j++; }
		}
		if (extra && !missed) { gap[a.length] = true; }
		return { hot: hot, gap: gap };
	}
	/* The word with everything lit that sets it apart from at least one of the others. */
	function lit(word, others) {
		var chars = Array.from(word), hot = [], gap = [];
		others.forEach(function (o) {
			var d = diff(word, o);
			d.hot.forEach(function (h, i) { if (h) { hot[i] = true; } });
			d.gap.forEach(function (g, i) { if (g) { gap[i] = true; } });
		});
		var html = '', open = false;
		chars.forEach(function (c, i) {
			if (open && (!hot[i] || gap[i])) { html += '</b>'; open = false; }
			if (gap[i] && !hot[i] && !hot[i - 1]) { html += '<i aria-hidden="true"></i>'; }
			if (hot[i] && !open) { html += '<b>'; open = true; }
			html += esc(c);
		});
		if (open) { html += '</b>'; }
		if (gap[chars.length] && !hot[chars.length - 1]) { html += '<i aria-hidden="true"></i>'; }
		return html;
	}
	function shuffle(list, rand) {
		var a = list.slice();
		for (var i = a.length - 1; i > 0; i--) {
			var j = Math.floor(rand() * (i + 1)), x = a[i];
			a[i] = a[j]; a[j] = x;
		}
		return a;
	}
	/* Every card is asked at least twice (six rounds for a pair), never twice in a row. */
	function deal(n, rand) {
		var out = [], times = n === 2 ? 3 : 2;
		for (var t = 0; t < times; t++) {
			var block = shuffle(Array.from({ length: n }, function (x, i) { return i; }), rand);
			if (out.length && block[0] === out[out.length - 1]) { block.push(block.shift()); }
			out = out.concat(block);
		}
		return out;
	}
	/* Star positions of a family with n cards in a 56 x 56 box. */
	function stars(n, turn) {
		return Array.from({ length: n }, function (x, i) {
			var a = (turn % 360) * Math.PI / 180 + i * 2 * Math.PI / n;
			return [Math.round((28 + 19 * Math.cos(a)) * 10) / 10, Math.round((28 + 19 * Math.sin(a)) * 10) / 10];
		});
	}
	function constellation(n, turn) {
		var p = stars(n, turn);
		var lines = p.map(function (a, i) {
			var b = p[(i + 1) % n];
			return n === 2 && i === 1 ? '' : '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>';
		}).join('');
		return '<svg viewBox="0 0 56 56" aria-hidden="true">' + lines + p.map(function (a, i) { return '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="' + (i ? 4.5 : 6) + '"/>'; }).join('') + '</svg>';
	}
	function words(g) { return g.cards.map(function (c) { return c.word; }); }
	function plain(s) { return String(s).replace(/\*\*|`/g, ''); }

	function memoryHtml(c) {
		if (c.recall === null) { return '<p class="rc-tw-mem">' + esc(xt('never')) + '</p>'; }
		var p = Math.round(c.recall * 100);
		return '<div class="rc-tw-mem">' + esc(xt('recall', { p: p + ' %' })) +
			(c.lapses ? ' · ' + esc(c.lapses === 1 ? xt('lapse1') : xt('lapses', { n: c.lapses })) : '') +
			'<div class="rc-tw-bar" aria-hidden="true"><span class="' + (p >= 90 ? '' : p >= 75 ? 'is-mid' : 'is-low') + '" style="width:' + Number(p) + '%"></span></div></div>';
	}

	function stageHtml(g) {
		var all = words(g);
		var cards = g.cards.map(function (c, i) {
			var w = c.word, len = Array.from(w).length;
			return '<li class="rc-tw-twin" style="--n:' + i + '">' +
				'<div class="rc-tw-word' + (len > 18 ? ' is-long' : len > 10 ? ' is-mid' : '') + '" role="text" aria-label="' + esc(w) + '">' + lit(w, all.filter(function (o, k) { return k !== i; })) + '</div>' +
				'<dl class="rc-tw-qa"><dt>' + esc(xt('q')) + '</dt><dd>' + esc(plain(c.q)) + '</dd><dt>' + esc(xt('a')) + '</dt><dd>' + esc(plain(c.a)) + '</dd></dl>' +
				memoryHtml(c) +
				'<div class="rc-tw-links"><a href="#/review/' + Number(g.deck) + '?card=' + Number(c.id) + '">' + esc(xt('review')) + '</a>' +
				(g.edit ? '<a href="#/deck/' + Number(g.deck) + '/edit?card=' + Number(c.id) + '">' + esc(xt('open')) + '</a>' : '') + '</div></li>';
		}).join('');
		var rounds = g.cards.length === 2 ? 6 : g.cards.length * 2;
		return '<div class="rc-tw-top"><div><h2>' + esc(xt('alike.' + g.side)) + '</h2><p>' + esc(g.title) + '</p></div><span class="rc-tw-badge">' + esc(xt('s.' + g.status)) + '</span></div>' +
			'<ul class="rc-tw-cards">' + cards + '</ul>' +
			'<div class="rc-tw-go"><button type="button" class="rc-tw-btn" data-duel>' + RC.icon('spark', 18) + '<span>' + esc(xt('duel')) + '</span></button><span>' + esc(xt('duelnote', { n: rounds })) + '</span></div>';
	}

	function tileHtml(g, i, on) {
		return '<li><button type="button" class="rc-tw-tile is-' + esc(g.status) + '" data-g="' + i + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
			constellation(g.cards.length, g.cards[0].id * 47) +
			'<span><strong>' + words(g).map(esc).join(' · ') + '</strong><small>' + esc(xt('s.' + g.status)) + ' · ' + esc(g.title) + '</small></span></button></li>';
	}

	/* ------------------------------------------------------------------ view */

	var memory = { deck: 0 };

	function view(main, route, params, ctx) {
		var wanted = Number((route.query && route.query.deck) || 0) || memory.deck;
		var data = null, at = 0, duel = null, seq = 0;

		main.innerHTML = '<div class="rc-tw"><header class="rc-tw-head"><div><h1>' + RC.icon('twins', 26) + '<span>' + esc(xt('title')) + '</span></h1>' +
			'<p>' + esc(xt('sub')) + '</p></div>' +
			'<label class="rc-tw-pick"><span>' + esc(xt('deck')) + '</span><select><option value="0">' + esc(xt('alldecks')) + '</option></select></label></header>' +
			'<div class="rc-tw-body"></div></div>';
		var sel = main.querySelector('select');
		var body = main.querySelector('.rc-tw-body');

		function load() {
			var mine = ++seq;
			duel = null;
			body.innerHTML = '<p class="rc-tw-wait" role="status">' + esc(xt('loading')) + '</p>';
			main.setAttribute('aria-busy', 'true');
			return RC.api.get('/api/twins?deck=' + (Number(sel.value) || 0), { silent: true }).then(function (d) {
				if (!ctx.alive() || mine !== seq) { return; }
				data = d;
				at = 0;
				main.removeAttribute('aria-busy');
				paint();
			}).catch(function () {
				if (!ctx.alive() || mine !== seq) { return; }
				main.removeAttribute('aria-busy');
				body.innerHTML = '<div class="rc-tw-empty" role="alert"><p>' + esc(xt('failed')) + '</p><button type="button" class="rc-btn" data-retry>' + esc(xt('retry')) + '</button></div>';
			});
		}

		function paint() {
			var d = data;
			if (d.status !== 'ok') {
				body.innerHTML = '<section class="rc-tw-empty">' +
					'<svg viewBox="0 0 160 80" aria-hidden="true" fill="none" stroke="var(--rc-accent)" stroke-width="2"><circle cx="46" cy="40" r="22"/><circle cx="114" cy="40" r="22" stroke-dasharray="4 6"/><path d="M76 40h8" stroke-linecap="round"/></svg>' +
					'<h2>' + esc(xt(d.status + '.t')) + '</h2><p>' + esc(xt(d.status + '.x', { c: d.searched })) + '</p>' +
					(d.status === 'nocards' ? '<a class="rc-btn rc-btn--primary" href="#/library">' + esc(xt('library')) + '</a>' : '') + '</section>' +
					(d.status === 'none' ? '<p class="rc-tw-foot">' + esc(xt('how')) + '</p>' : '');
				return;
			}
			var sum = d.found === 1 ? xt('sum1', { c: d.searched }) : xt('sum', { n: d.found, c: d.searched });
			if (d.tripping) { sum += ' · ' + (d.tripping === 1 ? xt('trip1') : xt('trip', { n: d.tripping })); }
			body.innerHTML = '<section class="rc-tw-stage" aria-live="polite"></section>' +
				'<div class="rc-tw-listhead"><h2>' + esc(xt('sky')) + '</h2><p>' + esc(sum) + '</p></div>' +
				'<ul class="rc-tw-list">' + d.groups.map(function (g, i) { return tileHtml(g, i, i === at); }).join('') + '</ul>' +
				'<p class="rc-tw-foot">' + esc(xt('how')) +
				(d.found > d.groups.length ? ' ' + esc(xt('shown', { n: d.groups.length })) : '') +
				(d.cardsCut ? ' ' + esc(xt('cardscut', { c: d.searched })) : '') + '</p>';
			stage(true);
		}

		function stage(enter) {
			var el = body.querySelector('.rc-tw-stage');
			var g = data.groups[at];
			el.className = 'rc-tw-stage is-' + g.status + (enter ? ' rc-tw-enter' : '');
			el.innerHTML = stageHtml(g);
		}

		/* ------------------------------------------------------------- duel */

		function start() {
			var g = data.groups[at];
			duel = { g: g, queue: deal(g.cards.length, Math.random), pos: 0, log: [] };
			ask();
		}

		function dots() {
			return '<div class="rc-tw-dots" aria-hidden="true">' + duel.queue.map(function (x, i) { return '<i class="' + (i < duel.log.length ? (duel.log[i] ? 'is-ok' : 'is-no') : '') + '"></i>'; }).join('') + '</div>';
		}

		function ask() {
			var el = body.querySelector('.rc-tw-stage');
			var g = duel.g, card = g.cards[duel.queue[duel.pos]];
			var order = shuffle(g.cards, Math.random);
			el.className = 'rc-tw-stage';
			el.innerHTML = '<div class="rc-tw-duel"><p>' + esc(xt('round', { i: duel.pos + 1, n: duel.queue.length })) + '</p>' + dots() +
				'<p class="rc-tw-ask">' + esc(plain(card.q)) + '</p><p class="rc-sr">' + esc(xt('which')) + '</p>' +
				'<div class="rc-tw-opts" role="group" aria-label="' + esc(xt('which')) + '">' + order.map(function (c) { return '<button type="button" class="rc-tw-opt" data-opt="' + Number(c.id) + '">' + esc(plain(c.a)) + '</button>'; }).join('') + '</div>' +
				'<p class="rc-tw-say" role="status"></p><div class="rc-tw-row"><button type="button" class="rc-tw-btn is-quiet" data-back>' + esc(xt('back')) + '</button><button type="button" class="rc-tw-btn" data-next hidden></button></div></div>';
			el.querySelector('[data-opt]').focus({ preventScroll: true });
			reveal(el);
		}

		/* keep the top of the stage below the sticky bar of a phone */
		function reveal(el) {
			if (el.getBoundingClientRect().top < 64) { el.scrollIntoView({ block: 'start' }); }
		}

		function answer(btn) {
			var el = body.querySelector('.rc-tw-stage');
			var g = duel.g, card = g.cards[duel.queue[duel.pos]];
			var picked = g.cards.filter(function (c) { return c.id === Number(btn.getAttribute('data-opt')); })[0];
			var ok = picked.id === card.id;
			duel.log.push(ok);
			Array.prototype.forEach.call(el.querySelectorAll('[data-opt]'), function (b) {
				b.disabled = true;
				var id = Number(b.getAttribute('data-opt'));
				if (id === card.id) { b.classList.add('is-ok'); b.insertAdjacentHTML('afterbegin', '<span class="rc-sr">' + esc(xt('right')) + ' </span>'); } else if (id === picked.id) { b.classList.add('is-no'); }
			});
			el.querySelector('.rc-tw-say').textContent = ok ? xt('right') : xt('wrong', { a: plain(picked.a), q: plain(picked.q) });
			var dot = el.querySelectorAll('.rc-tw-dots i')[duel.log.length - 1];
			dot.className = ok ? 'is-ok' : 'is-no';
			var next = el.querySelector('[data-next]');
			next.textContent = xt(duel.pos + 1 < duel.queue.length ? 'next' : 'result');
			next.hidden = false;
			next.focus({ preventScroll: true });
		}

		function result() {
			var el = body.querySelector('.rc-tw-stage');
			var right = duel.log.filter(Boolean).length, n = duel.queue.length;
			el.innerHTML = '<div class="rc-tw-duel">' + dots() + '<p class="rc-tw-score">' + right + ' / ' + n + '</p>' +
				'<h2 tabindex="-1">' + esc(xt('score', { x: right, n: n })) + '</h2><p class="rc-tw-say">' + esc(xt(right === n ? 'perfect' : 'mixed')) + '</p>' +
				'<div class="rc-tw-row"><button type="button" class="rc-tw-btn" data-duel>' + esc(xt('again')) + '</button><button type="button" class="rc-tw-btn is-quiet" data-back>' + esc(xt('back')) + '</button></div></div>';
			el.querySelector('h2').focus({ preventScroll: true });
			reveal(el);
		}

		body.addEventListener('click', function (e) {
			var b = e.target.closest ? e.target.closest('button') : null;
			if (!b || b.disabled) { return; }
			if (b.hasAttribute('data-retry')) {
				load();
			} else if (b.hasAttribute('data-g')) {
				duel = null;
				at = Number(b.getAttribute('data-g'));
				Array.prototype.forEach.call(body.querySelectorAll('[data-g]'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
				stage(true);
				reveal(body.querySelector('.rc-tw-stage'));
			} else if (b.hasAttribute('data-duel')) {
				start();
			} else if (b.hasAttribute('data-opt')) {
				answer(b);
			} else if (b.hasAttribute('data-next')) {
				duel.pos++;
				if (duel.pos < duel.queue.length) { ask(); } else { result(); }
			} else if (b.hasAttribute('data-back')) {
				duel = null;
				stage(false);
				body.querySelector('[data-duel]').focus({ preventScroll: true });
			}
		});
		sel.addEventListener('change', function () { memory.deck = Number(sel.value) || 0; load(); });

		return RC.api.get('/api/decks', { silent: true }).catch(function () { return []; }).then(function (decks) {
			if (!ctx.alive()) { return; }
			var rows = (Array.isArray(decks) ? decks : (decks && decks.decks) || []).filter(function (x) { return x && !(x.deletedAt || x.deleted_at); });
			sel.insertAdjacentHTML('beforeend', rows.map(function (x) { return '<option value="' + Number(x.id) + '">' + esc(x.title || '') + '</option>'; }).join(''));
			if (rows.some(function (x) { return Number(x.id) === wanted; })) { sel.value = String(wanted); }
			return load();
		});
	}

	RC.twins = { view: view, TT: TT, _pure: { diff: diff, lit: lit, deal: deal, stars: stars, stageHtml: stageHtml, tileHtml: tileHtml } };
})();
