/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — Reading Lens ("Leselupe" / "Lente di lettura").
 * Sends a pasted text to POST /api/lens and lights it up: every term of the learner's cards glows
 * by the chance FSRS gives for remembering it today (or in n days). Faded terms can be refreshed on
 * the spot, and words without a card can become cards. All text enters the DOM escaped.
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.core || RC.lens) {
		return;
	}
	var esc = RC.esc;
	var MAX = 20000;

	/* prettier-ignore */
	var TT = {
		'title': ['Reading Lens', 'Leselupe', 'Lente di lettura'],
		'sub': ['Paste any text. Every word you have a card for lights up by how well you remember it today.', 'Füge einen beliebigen Text ein. Jedes Wort, zu dem du eine Karte hast, leuchtet so hell, wie gut du es heute noch weißt.', 'Incolla un testo qualsiasi. Ogni parola per cui hai una carta si accende in base a quanto la ricordi oggi.'],
		'deck': ['Deck', 'Deck', 'Mazzo'],
		'alldecks': ['All decks', 'Alle Decks', 'Tutti i mazzi'],
		'label': ['Your text', 'Dein Text', 'Il tuo testo'],
		'ph': ['A textbook page, an article, song lyrics you wrote down, the exam topics …', 'Eine Buchseite, ein Artikel, die Themen der Klassenarbeit …', 'Una pagina del libro, un articolo, gli argomenti della verifica…'],
		'go': ['Light up the text', 'Text beleuchten', 'Illumina il testo'],
		'private': ['The text is only analysed, never saved.', 'Der Text wird nur ausgewertet, nie gespeichert.', 'Il testo viene solo analizzato, mai salvato.'],
		'count': ['{n} of {m} characters', '{n} von {m} Zeichen', '{n} di {m} caratteri'],
		'need': ['Paste a text first.', 'Füge zuerst einen Text ein.', 'Incolla prima un testo.'],
		'loading': ['Looking through your cards…', 'Deine Karten werden durchsucht …', 'Sto cercando tra le tue carte…'],
		'failed': ['The text could not be analysed. Check your connection and try again.', 'Der Text konnte nicht ausgewertet werden. Prüfe die Verbindung und versuche es erneut.', 'Non è stato possibile analizzare il testo. Controlla la connessione e riprova.'],
		'edit': ['Change the text', 'Text ändern', 'Cambia testo'],
		'how.t': ['How it works', 'So funktioniert’s', 'Come funziona'],
		'how.1': ['Paste a text you want to understand or learn.', 'Füge einen Text ein, den du verstehen oder lernen willst.', 'Incolla un testo che vuoi capire o studiare.'],
		'how.2': ['See at a glance what you still know and what is fading.', 'Sieh auf einen Blick, was noch sitzt und was verblasst.', 'Vedi subito cosa sai ancora e cosa sta sbiadendo.'],
		'how.3': ['Refresh the faded words and turn new ones into cards.', 'Frische Verblasstes auf und mach aus neuen Wörtern Karten.', 'Rinfresca le parole sbiadite e trasforma le nuove in carte.'],
		'big': ['of your terms on this page you would recall today', 'deiner Begriffe auf dieser Seite weißt du heute noch', 'dei tuoi termini in questa pagina li ricordi oggi'],
		'big.later': ['of your terms on this page you would recall in {n} days', 'deiner Begriffe auf dieser Seite weißt du in {n} Tagen noch', 'dei tuoi termini in questa pagina li ricorderai tra {n} giorni'],
		'about': ['about {x} of {n}', 'etwa {x} von {n}', 'circa {x} su {n}'],
		'solid': ['Solid', 'Sitzt', 'Solide'],
		'fading': ['Fading', 'Verblasst', 'Sbiadisce'],
		'faint': ['Nearly gone', 'Fast weg', 'Quasi persa'],
		'new': ['Not learned yet', 'Noch nicht gelernt', 'Non ancora studiata'],
		'nocard': ['No card', 'Keine Karte', 'Senza carta'],
		'time': ['Look ahead without reviewing', 'Blick nach vorn ohne Wiederholen', 'Guarda avanti senza ripassare'],
		'today': ['Today', 'Heute', 'Oggi'],
		'indays': ['In {n} days', 'In {n} Tagen', 'Tra {n} giorni'],
		'inday': ['Tomorrow', 'Morgen', 'Domani'],
		'play': ['Watch it fade', 'Beim Verblassen zusehen', 'Guardalo sbiadire'],
		'stop': ['Stop', 'Anhalten', 'Ferma'],
		'warm': ['Refresh {n} weak terms', '{n} schwache Begriffe auffrischen', 'Rinfresca {n} termini deboli'],
		'warm1': ['Refresh 1 weak term', '1 schwachen Begriff auffrischen', 'Rinfresca 1 termine debole'],
		'warm.none': ['Nothing to refresh: every term found is solid today.', 'Nichts aufzufrischen: Alle gefundenen Begriffe sitzen heute.', 'Niente da rinfrescare: oggi tutti i termini trovati sono solidi.'],
		'warm.t': ['Warm-up {i} of {n}', 'Aufwärmen {i} von {n}', 'Riscaldamento {i} di {n}'],
		'warm.done': ['Done. The page is brighter now.', 'Fertig. Die Seite leuchtet heller.', 'Fatto. La pagina è più luminosa.'],
		'warm.sum': ['{n} answers saved as normal reviews.', '{n} Antworten als normale Wiederholungen gespeichert.', '{n} risposte salvate come normali ripassi.'],
		'warm.sum1': ['1 answer saved as a normal review.', '1 Antwort als normale Wiederholung gespeichert.', '1 risposta salvata come normale ripasso.'],
		'warm.fail': ['This answer could not be saved.', 'Diese Antwort konnte nicht gespeichert werden.', 'Non è stato possibile salvare la risposta.'],
		'show': ['Show answer', 'Antwort zeigen', 'Mostra risposta'],
		'r1': ['Again', 'Nochmal', 'Ancora'],
		'r2': ['Hard', 'Schwer', 'Difficile'],
		'r3': ['Good', 'Gut', 'Bene'],
		'r4': ['Easy', 'Einfach', 'Facile'],
		'close': ['Close', 'Schließen', 'Chiudi'],
		'tap': ['Tap a marked word to see its card.', 'Tippe auf ein markiertes Wort, um seine Karte zu sehen.', 'Tocca una parola segnata per vedere la sua carta.'],
		'chance': ['{p} chance you know it today', '{p} Chance, dass du es heute weißt', '{p} di probabilità che oggi la sappia'],
		'chance.later': ['{p} chance you know it in {n} days', '{p} Chance, dass du es in {n} Tagen weißt', '{p} di probabilità che la sappia tra {n} giorni'],
		'never': ['In your deck, never reviewed.', 'In deinem Deck, noch nie wiederholt.', 'Nel tuo mazzo, mai ripassata.'],
		'near': ['Matched as another form of “{t}”.', 'Als andere Form von „{t}“ erkannt.', 'Riconosciuta come altra forma di «{t}».'],
		'times': ['{n} times in this text', '{n}-mal in diesem Text', '{n} volte in questo testo'],
		'opencard': ['Open the card', 'Karte öffnen', 'Apri la carta'],
		'word.a': ['{w}: {s}', '{w}: {s}', '{w}: {s}'],
		'un.t': ['Words without a card', 'Wörter ohne Karte', 'Parole senza carta'],
		'un.x': ['Recall cannot know whether you know these. Tap one to make a card.', 'Ob du diese kennst, kann Recall nicht wissen. Tippe auf eines, um eine Karte anzulegen.', 'Recall non può sapere se le conosci. Toccane una per creare una carta.'],
		'add.t': ['New card', 'Neue Karte', 'Nuova carta'],
		'add.front': ['Front', 'Vorderseite', 'Fronte'],
		'add.back': ['Meaning', 'Bedeutung', 'Significato'],
		'add.ctx': ['Keep the sentence as an example', 'Satz als Beispiel mitnehmen', 'Tieni la frase come esempio'],
		'add.go': ['Add card', 'Karte anlegen', 'Aggiungi carta'],
		'add.ok': ['Card added.', 'Karte angelegt.', 'Carta aggiunta.'],
		'add.dup': ['This card already exists in the deck.', 'Diese Karte gibt es im Deck schon.', 'Questa carta esiste già nel mazzo.'],
		'add.fail': ['The card could not be added.', 'Die Karte konnte nicht angelegt werden.', 'Non è stato possibile aggiungere la carta.'],
		'add.nodeck': ['You have no deck you may add cards to.', 'Du hast kein Deck, dem du Karten hinzufügen darfst.', 'Non hai un mazzo a cui aggiungere carte.'],
		'nocards.t': ['No cards to look for yet', 'Noch keine Karten zum Suchen', 'Ancora nessuna carta da cercare'],
		'nocards.x': ['The lens compares a text with your cards. Create a deck or take one from the library.', 'Die Leselupe vergleicht einen Text mit deinen Karten. Lege ein Deck an oder nimm eines aus der Bibliothek.', 'La lente confronta un testo con le tue carte. Crea un mazzo o prendine uno dalla biblioteca.'],
		'nomatch.t': ['None of your cards appears in this text', 'Keine deiner Karten kommt in diesem Text vor', 'Nessuna delle tue carte compare in questo testo'],
		'nomatch.x': ['Only short terms (up to five words) and cloze answers can be found. Pick another deck, or make cards from the words below.', 'Gefunden werden nur kurze Begriffe (bis fünf Wörter) und Lückenantworten. Wähle ein anderes Deck oder mach Karten aus den Wörtern unten.', 'Si trovano solo termini brevi (fino a cinque parole) e risposte a buco. Scegli un altro mazzo o crea carte dalle parole qui sotto.'],
		'library': ['Open the library', 'Zur Bibliothek', 'Apri la biblioteca'],
		'foot': ['{w} words read. Only your own review history is used.', '{w} Wörter gelesen. Es zählt nur dein eigener Lernstand.', '{w} parole lette. Conta solo la tua cronologia di ripasso.'],
		'cut': ['Only the first {m} characters were read.', 'Nur die ersten {m} Zeichen wurden gelesen.', 'Sono stati letti solo i primi {m} caratteri.'],
		'cardscut': ['You have very many cards: pick one deck to search all of it.', 'Du hast sehr viele Karten: Wähle ein Deck, um es vollständig zu durchsuchen.', 'Hai moltissime carte: scegli un mazzo per cercarlo per intero.'],
		'page': ['Your text, marked', 'Dein Text, markiert', 'Il tuo testo, segnato']
	};

	function li() { var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'de'; return l === 'en' ? 0 : l === 'it' ? 2 : 1; }
	function xt(k, v) {
		var r = TT[k];
		var s = r ? (r[li()] || r[1]) : k;
		if (v) { Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(String(v[x])); }); }
		return s;
	}

	/* ------------------------------------------------------------ pure helpers */

	/* Chance of remembering a term `offset` days after `now`; null = never reviewed. */
	function chance(term, curve, now, offset) {
		if (!term.last || !term.stability) { return null; }
		var days = Math.max(0, (now - term.last) / 86400 + (offset || 0));
		return Math.pow(1 + curve.factor * days / term.stability, curve.decay);
	}
	function level(p) { return p === null ? 'new' : p >= 0.9 ? 'solid' : p >= 0.75 ? 'fading' : 'faint'; }
	/* Distinct terms: how many would be recalled (a never reviewed one counts as not yet learned). */
	function tally(d, offset) {
		var out = { n: d.terms.length, sum: 0, solid: 0, fading: 0, faint: 0, new: 0 };
		d.terms.forEach(function (t) {
			var p = chance(t, d.curve, d.now, offset);
			out.sum += p || 0;
			out[level(p)]++;
		});
		out.pct = out.n ? Math.round(out.sum / out.n * 100) : 0;
		return out;
	}
	/* What a warm-up asks: everything not solid today, weakest first, one question per card, at most 20. */
	function weak(d) {
		var seen = {};
		return d.terms.map(function (t, i) { return { i: i, p: chance(t, d.curve, d.now, 0), t: t }; })
			.filter(function (x) { return (x.p === null || x.p < 0.9) && !x.t.suspended; })
			.sort(function (a, b) { return (a.p === null ? 2 : a.p) - (b.p === null ? 2 : b.p) || a.i - b.i; })
			.filter(function (x) { if (seen[x.t.card]) { return false; } seen[x.t.card] = true; return true; })
			.slice(0, 20).map(function (x) { return x.i; });
	}
	function pageHtml(d) {
		return d.parts.map(function (p) {
			if (typeof p === 'string') { return esc(p); }
			if (p.i !== undefined) { return '<button type="button" class="rc-lz-w" data-i="' + Number(p.i) + '">' + esc(p.t) + '</button>'; }
			return '<button type="button" class="rc-lz-u" data-u="' + Number(p.u) + '">' + esc(p.t) + '</button>';
		}).join('');
	}

	function uuid() {
		var b = new Uint8Array(16);
		window.crypto.getRandomValues(b);
		return Array.prototype.map.call(b, function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('');
	}
	function pc(p) { return Math.round(p * 100) + ' %'; }

	/* ------------------------------------------------------------------ view */

	/* kept while the app is open, so that a look at a card does not lose the text */
	var memory = { text: '', deck: 0 };

	function ring(pct) {
		return '<svg class="rc-lz-ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/>' +
			'<circle class="v" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="100" stroke-dashoffset="' + (100 - pct) + '"/></svg>';
	}

	function view(main, route, params, ctx) {
		var wanted = Number((route.query && route.query.deck) || 0) || memory.deck;
		var data = null;
		var offset = 0;
		var timer = 0;
		var seq = 0;
		var warm = null;

		main.innerHTML = '<div class="rc-lz"><header class="rc-lz-head"><div><h1>' + RC.icon('lens', 26) + '<span>' + esc(xt('title')) + '</span></h1>' +
			'<p class="rc-lz-muted">' + esc(xt('sub')) + '</p></div>' +
			'<label class="rc-lz-pick"><span>' + esc(xt('deck')) + '</span><select><option value="0">' + esc(xt('alldecks')) + '</option></select></label></header>' +
			'<form class="rc-lz-card rc-lz-input"><label for="rc-lz-text">' + esc(xt('label')) + '</label>' +
			'<textarea id="rc-lz-text" rows="9" maxlength="' + MAX + '" placeholder="' + esc(xt('ph')) + '"></textarea>' +
			'<div class="rc-lz-bar"><button type="submit" class="rc-btn rc-btn--primary">' + RC.icon('lens', 18) + '<span>' + esc(xt('go')) + '</span></button>' +
			'<span class="rc-lz-muted">' + esc(xt('private')) + '</span><span class="rc-lz-muted rc-lz-count"></span></div>' +
			'<p class="rc-lz-err" role="alert"></p></form>' +
			'<ol class="rc-lz-how">' + [1, 2, 3].map(function (i) { return '<li><b aria-hidden="true">' + i + '</b><span>' + esc(xt('how.' + i)) + '</span></li>'; }).join('') + '</ol>' +
			'<div class="rc-lz-result"></div></div>';

		var root = main.querySelector('.rc-lz');
		var sel = root.querySelector('select');
		var form = root.querySelector('form');
		var area = root.querySelector('textarea');
		var how = root.querySelector('.rc-lz-how');
		var out = root.querySelector('.rc-lz-result');
		var err = root.querySelector('.rc-lz-err');
		var count = root.querySelector('.rc-lz-count');
		area.value = memory.text;

		function counted() { count.textContent = area.value ? xt('count', { n: area.value.length, m: MAX }) : ''; }
		area.addEventListener('input', function () { memory.text = area.value; err.textContent = ''; counted(); });
		area.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
		form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
		sel.addEventListener('change', function () { memory.deck = Number(sel.value) || 0; if (data) { run(); } });
		counted();

		function halt() {
			if (timer) { window.clearInterval(timer); timer = 0; }
			var b = out.querySelector('[data-play] span');
			if (b) { b.textContent = xt('play'); }
		}

		function run(keepScroll) {
			halt();
			if (!area.value.trim()) { err.textContent = xt('need'); area.focus(); return Promise.resolve(); }
			var mine = ++seq;
			memory.text = area.value;
			if (!keepScroll) {
				warm = null;
				out.innerHTML = '<p class="rc-lz-wait" role="status">' + esc(xt('loading')) + '</p>';
			}
			main.setAttribute('aria-busy', 'true');
			return RC.api.post('/api/lens', { text: area.value, deck: Number(sel.value) || 0 }, { silent: true }).then(function (d) {
				if (!ctx.alive() || mine !== seq) { return; }
				data = d;
				offset = 0;
				main.removeAttribute('aria-busy');
				paint(keepScroll);
				if (!keepScroll && d.status !== 'nocards') {
					form.hidden = true;
					how.hidden = true;
				}
			}).catch(function () {
				if (!ctx.alive() || mine !== seq) { return; }
				main.removeAttribute('aria-busy');
				out.innerHTML = '';
				form.hidden = false;
				err.textContent = xt('failed');
			});
		}

		/* ------------------------------------------------------------ result */

		function empty(kind) {
			return '<section class="rc-lz-card rc-lz-empty"><h2>' + esc(xt(kind + '.t')) + '</h2><p class="rc-lz-muted">' + esc(xt(kind + '.x')) + '</p>' +
				(kind === 'nocards' ? '<a class="rc-btn rc-btn--primary" href="#/library">' + esc(xt('library')) + '</a>' : '') + '</section>';
		}

		function paint(keep) {
			var d = data;
			if (d.status === 'nocards') { out.innerHTML = empty('nocards'); return; }
			var side = d.status === 'ok'
				? '<div class="rc-lz-card rc-lz-score"><div class="rc-lz-gauge">' + ring(0) + '<strong data-pct></strong></div>' +
					'<p class="rc-lz-bigl" data-big></p><p class="rc-lz-muted" data-about></p>' +
					'<ul class="rc-lz-legend">' + ['solid', 'fading', 'faint', 'new'].map(function (k) { return '<li class="is-' + k + '"><i aria-hidden="true">Aa</i><span>' + esc(xt(k)) + '</span><b data-n="' + k + '"></b></li>'; }).join('') +
					'<li class="is-none"><i aria-hidden="true">Aa</i><span>' + esc(xt('nocard')) + '</span><b></b></li></ul>' +
					'<div class="rc-lz-time"><label for="rc-lz-days">' + esc(xt('time')) + '</label><output data-when></output>' +
					'<input id="rc-lz-days" type="range" min="0" max="90" step="1" value="0">' +
					'<button type="button" class="rc-btn" data-play>' + RC.icon('clock', 17) + '<span>' + esc(xt('play')) + '</span></button></div>' +
					'<div class="rc-lz-warmbtn"></div></div>'
				: '';
			out.innerHTML = '<div class="rc-lz-grid' + (side ? '' : ' is-single') + '">' +
				'<div class="rc-lz-main">' + (d.status === 'nomatch' ? empty('nomatch') : '') +
				'<section class="rc-lz-card rc-lz-sheet" aria-label="' + esc(xt('page')) + '"><div class="rc-lz-sheethead"><p class="rc-lz-muted">' + esc(d.status === 'ok' ? xt('tap') : '') + '</p>' +
				'<button type="button" class="rc-btn" data-change>' + RC.icon('back', 16) + '<span>' + esc(xt('edit')) + '</span></button></div>' +
				'<div class="rc-lz-page">' + pageHtml(d) + '</div></section></div>' +
				(side ? '<aside class="rc-lz-side">' + side + '<div class="rc-lz-pane" aria-live="polite"></div></aside>' : '<div class="rc-lz-pane" aria-live="polite"></div>') +
				'</div>' + unknowns(d) +
				'<p class="rc-lz-foot">' + esc(xt('foot', { w: d.words })) + (d.textCut ? ' ' + esc(xt('cut', { m: MAX })) : '') + (d.cardsCut ? ' ' + esc(xt('cardscut')) : '') + '</p>';
			light();
			/* the words light up one after the other, once */
			var sheet = out.querySelector('.rc-lz-page');
			Array.prototype.forEach.call(sheet.querySelectorAll('.rc-lz-w'), function (b, i) { b.style.setProperty('--n', Math.min(i, 30)); });
			if (!keep) {
				sheet.classList.add('is-enter');
				window.setTimeout(function () { sheet.classList.remove('is-enter'); }, 2600);
			}
			var range = out.querySelector('#rc-lz-days');
			if (range) {
				range.addEventListener('input', function () { halt(); offset = Number(range.value); light(); });
				out.querySelector('[data-play]').addEventListener('click', function () {
					if (timer) { halt(); return; }
					if (offset >= 90) { offset = 0; }
					if (RC.reducedMotion && RC.reducedMotion()) { offset = 90; range.value = 90; light(); return; }
					out.querySelector('[data-play] span').textContent = xt('stop');
					timer = window.setInterval(function () {
						if (!ctx.alive() || offset >= 90) { halt(); return; }
						offset += 1;
						range.value = offset;
						light();
					}, 90);
				});
			}
		}

		/* Colours, numbers and labels for the chosen day; the DOM of the page stays. */
		function light() {
			var d = data;
			Array.prototype.forEach.call(out.querySelectorAll('.rc-lz-w'), function (b) {
				var t = d.terms[Number(b.getAttribute('data-i'))];
				var p = chance(t, d.curve, d.now, offset);
				var k = level(p);
				b.className = 'rc-lz-w is-' + k + (b.classList.contains('is-on') ? ' is-on' : '') + (b.classList.contains('is-flash') ? ' is-flash' : '');
				b.style.setProperty('--glow', p === null ? '0.6' : Math.max(0, Math.min(1, (p - 0.5) * 2)).toFixed(2));
				b.setAttribute('aria-label', xt('word.a', { w: b.textContent, s: xt(k) + (p === null ? '' : ', ' + pc(p)) }));
			});
			var score = out.querySelector('.rc-lz-score');
			if (!score) { return; }
			var sum = tally(d, offset);
			score.querySelector('[data-pct]').textContent = sum.pct + ' %';
			score.querySelector('.rc-lz-ring .v').setAttribute('stroke-dashoffset', 100 - sum.pct);
			score.querySelector('[data-big]').textContent = offset ? xt('big.later', { n: offset }) : xt('big');
			score.querySelector('[data-about]').textContent = xt('about', { x: Math.round(sum.sum), n: sum.n });
			['solid', 'fading', 'faint', 'new'].forEach(function (k) { score.querySelector('[data-n="' + k + '"]').textContent = sum[k]; });
			score.querySelector('[data-when]').textContent = offset === 0 ? xt('today') : offset === 1 ? xt('inday') : xt('indays', { n: offset });
			var slot = score.querySelector('.rc-lz-warmbtn');
			var n = weak(d).length;
			var want = String(n) + (warm ? 'w' : '');
			if (slot.getAttribute('data-state') !== want) {
				slot.setAttribute('data-state', want);
				slot.innerHTML = warm ? '' : n ? '<button type="button" class="rc-btn rc-btn--primary" data-warm>' + RC.icon('cards', 18) + '<span>' + esc(n === 1 ? xt('warm1') : xt('warm', { n: n })) + '</span></button>'
					: '<p class="rc-lz-muted">' + esc(xt('warm.none')) + '</p>';
			}
		}

		function unknowns(d) {
			if (!d.unknown.length) { return ''; }
			return '<section class="rc-lz-card rc-lz-un"><h2>' + esc(xt('un.t')) + '</h2><p class="rc-lz-muted">' + esc(xt('un.x')) + '</p><ul>' +
				d.unknown.map(function (w, i) { return '<li><button type="button" data-u="' + i + '">' + esc(w.word) + (w.count > 1 ? '<small>' + w.count + '</small>' : '') + '</button></li>'; }).join('') + '</ul></section>';
		}

		/* ------------------------------------------------------------- panes */

		function pane(html) {
			var el = out.querySelector('.rc-lz-pane');
			el.innerHTML = html ? '<div class="rc-lz-card rc-lz-detail">' + (warm ? '' : '<button type="button" class="rc-lz-x" data-x aria-label="' + esc(xt('close')) + '">×</button>') + html + '</div>' : '';
			return el;
		}

		function select(btn) {
			Array.prototype.forEach.call(out.querySelectorAll('.is-on'), function (b) { b.classList.remove('is-on'); });
			if (btn) { btn.classList.add('is-on'); }
		}

		function detail(i) {
			var d = data, t = d.terms[i];
			var p = chance(t, d.curve, d.now, offset);
			var info = d.decks.filter(function (x) { return x.id === t.deck; })[0] || {};
			var el = out.querySelector('button.rc-lz-w[data-i="' + i + '"]');
			var near = Array.prototype.some.call(d.parts, function (x) { return x.i === i && x.near; });
			pane('<p class="rc-lz-eyebrow is-' + level(p) + '">' + esc(xt(level(p))) + (info.title ? ' · ' + esc(info.title) : '') + '</p>' +
				'<div class="rc-lz-q">' + RC.md(t.question) + '</div>' +
				'<details><summary>' + esc(xt('show')) + '</summary><div class="rc-lz-a">' + RC.md(t.answer) + '</div></details>' +
				'<p class="rc-lz-muted">' + esc(p === null ? xt('never') : offset ? xt('chance.later', { p: pc(p), n: offset }) : xt('chance', { p: pc(p) })) +
				(t.count > 1 ? ' · ' + esc(xt('times', { n: t.count })) : '') + (near ? ' · ' + esc(xt('near', { t: t.term })) : '') + '</p>' +
				'<a class="rc-btn" href="#/deck/' + Number(t.deck) + (info.edit ? '/edit?card=' + Number(t.card) : '') + '">' + esc(xt('opencard')) + '</a>');
			select(el);
		}

		function addForm(u) {
			var d = data, w = d.unknown[u];
			var decks = d.decks.filter(function (x) { return x.edit; });
			var chosen = Number(sel.value) || Number(memory.addDeck) || 0;
			var el = pane('<p class="rc-lz-eyebrow">' + esc(xt('add.t')) + '</p><p class="rc-lz-ctx">' + esc(w.sentence) + '</p>' + (decks.length
				? '<form class="rc-lz-add"><label>' + esc(xt('add.front')) + '<input name="front" maxlength="200" required></label>' +
					'<label>' + esc(xt('add.back')) + '<input name="back" maxlength="500" required autocomplete="off"></label>' +
					'<label>' + esc(xt('deck')) + '<select name="deck">' + decks.map(function (x) { return '<option value="' + Number(x.id) + '"' + (x.id === chosen ? ' selected' : '') + '>' + esc(x.title) + '</option>'; }).join('') + '</select></label>' +
					'<label class="rc-lz-check"><input type="checkbox" name="ctx" checked> <span>' + esc(xt('add.ctx')) + '</span></label>' +
					'<button type="submit" class="rc-btn rc-btn--primary">' + esc(xt('add.go')) + '</button><p class="rc-lz-err" role="alert"></p></form>'
				: '<p class="rc-lz-muted">' + esc(xt('add.nodeck')) + '</p>'));
			var f = el.querySelector('form');
			if (!f) { return; }
			f.elements.front.value = w.word;
			f.elements.back.focus({ preventScroll: true });
			f.addEventListener('submit', function (e) {
				e.preventDefault();
				var front = f.elements.front.value.trim(), back = f.elements.back.value.trim();
				if (!front || !back) { return; }
				var deck = Number(f.elements.deck.value);
				memory.addDeck = deck;
				var btn = f.querySelector('button');
				btn.disabled = true;
				RC.api.post('/api/decks/' + deck + '/cards', { front: front, back: f.elements.ctx.checked ? back + '\n\n„' + w.sentence + '“' : back }, { silent: true }).then(function () {
					if (!ctx.alive()) { return; }
					RC.toast(xt('add.ok'), 'success');
					var y = window.scrollY;
					run(true).then(function () { window.scrollTo(0, y); });
				}).catch(function (e2) {
					btn.disabled = false;
					f.querySelector('.rc-lz-err').textContent = xt(e2 && e2.code === 'duplicate_card' ? 'add.dup' : 'add.fail');
				});
			});
		}

		/* ----------------------------------------------------------- warm-up */

		function ask() {
			if (warm.pos >= warm.queue.length) {
				var saved = warm.saved;
				warm = null;
				select(null);
				pane('<p class="rc-lz-eyebrow is-solid">' + esc(xt('warm.done')) + '</p><p>' + esc(saved === 1 ? xt('warm.sum1') : xt('warm.sum', { n: saved })) + '</p>');
				light();
				return;
			}
			var i = warm.queue[warm.pos], t = data.terms[i];
			var started = Date.now();
			var el = pane('<p class="rc-lz-eyebrow">' + esc(xt('warm.t', { i: warm.pos + 1, n: warm.queue.length })) + '</p>' +
				'<div class="rc-lz-q">' + RC.md(t.question) + '</div>' +
				'<div class="rc-lz-a" hidden>' + RC.md(t.answer) + '</div>' +
				'<button type="button" class="rc-btn rc-btn--primary rc-lz-show">' + esc(xt('show')) + '</button>' +
				'<div class="rc-lz-rate" hidden>' + [1, 2, 3, 4].map(function (r) { return '<button type="button" class="rc-btn is-r' + r + '" data-r="' + r + '">' + esc(xt('r' + r)) + '</button>'; }).join('') + '</div>' +
				'<p class="rc-lz-err" role="alert"></p><button type="button" class="rc-lz-x" data-x aria-label="' + esc(xt('close')) + '">×</button>');
			var word = out.querySelector('button.rc-lz-w[data-i="' + i + '"]');
			select(word);
			/* on a phone the warm-up covers the lower half: bring the word to the top */
			if (word) { word.scrollIntoView({ block: window.innerWidth > 900 ? 'nearest' : 'start' }); }
			var show = el.querySelector('.rc-lz-show');
			show.focus({ preventScroll: true });
			show.addEventListener('click', function () {
				show.hidden = true;
				el.querySelector('.rc-lz-a').hidden = false;
				el.querySelector('.rc-lz-rate').hidden = false;
				el.querySelector('[data-r="3"]').focus({ preventScroll: true });
			});
			Array.prototype.forEach.call(el.querySelectorAll('[data-r]'), function (b) {
				b.addEventListener('click', function () {
					var rating = Number(b.getAttribute('data-r'));
					Array.prototype.forEach.call(el.querySelectorAll('[data-r]'), function (x) { x.disabled = true; });
					RC.api.post('/api/review', { cardId: t.card, rating: rating, elapsedMs: Math.min(3600000, Date.now() - started), clientId: uuid(), focus: 'card' }, { silent: true }).then(function (res) {
						if (!ctx.alive() || !warm) { return; }
						var at = Math.floor(Date.now() / 1000);
						data.now = Math.max(data.now, at);
						data.terms.forEach(function (x) {
							if (x.card === t.card && res && res.state) { x.stability = res.state.stability; x.last = at; }
						});
						warm.saved++;
						warm.pos++;
						Array.prototype.forEach.call(out.querySelectorAll('.rc-lz-w'), function (w) {
							if (data.terms[Number(w.getAttribute('data-i'))].card === t.card) { w.classList.add('is-flash'); }
						});
						light();
						ask();
					}).catch(function () {
						Array.prototype.forEach.call(el.querySelectorAll('[data-r]'), function (x) { x.disabled = false; });
						var p = el.querySelector('.rc-lz-err');
						if (p) { p.textContent = xt('warm.fail'); }
					});
				});
			});
		}

		out.addEventListener('click', function (e) {
			var b = e.target.closest ? e.target.closest('button') : null;
			if (!b) { return; }
			if (b.hasAttribute('data-change')) {
				halt();
				seq++;
				data = null;
				warm = null;
				out.innerHTML = '';
				form.hidden = false;
				how.hidden = false;
				area.focus();
			} else if (b.hasAttribute('data-warm')) {
				halt();
				offset = 0;
				out.querySelector('#rc-lz-days').value = 0;
				warm = { queue: weak(data), pos: 0, saved: 0 };
				light();
				ask();
			} else if (b.hasAttribute('data-x')) {
				warm = null;
				select(null);
				pane('');
				light();
			} else if (b.hasAttribute('data-i') && !warm) {
				detail(Number(b.getAttribute('data-i')));
			} else if (b.hasAttribute('data-u') && !warm) {
				addForm(Number(b.getAttribute('data-u')));
				select(b);
			}
		});

		return RC.api.get('/api/decks', { silent: true }).catch(function () { return []; }).then(function (decks) {
			if (!ctx.alive()) { return; }
			var rows = (Array.isArray(decks) ? decks : (decks && decks.decks) || []).filter(function (x) { return x && !(x.deletedAt || x.deleted_at); });
			sel.insertAdjacentHTML('beforeend', rows.map(function (x) { return '<option value="' + Number(x.id) + '">' + esc(x.title || '') + '</option>'; }).join(''));
			if (rows.some(function (x) { return Number(x.id) === wanted; })) { sel.value = String(wanted); }
			if (memory.text.trim()) { return run(); }
		});
	}

	RC.lens = { view: view, TT: TT, _pure: { chance: chance, level: level, tally: tally, weak: weak, pageHtml: pageHtml } };
})();
