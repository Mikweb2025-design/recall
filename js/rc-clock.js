/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — Memory Clock ("Gedächtnisuhr" / "Orologio della memoria").
 * Calls /api/clock and draws the learner's own 24 hours: each petal points outwards when recall at
 * that hour was better than FSRS expected (compared with the learner's usual) and inwards when it
 * was worse. All numbers come from the server; all text is escaped.
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.core || RC.clock) {
		return;
	}
	var esc = RC.esc;
	var KEY = 'rc.clock.v1';

	/* prettier-ignore */
	var TT = {
		'title': ['Memory Clock', 'Gedächtnisuhr', 'Orologio della memoria'],
		'sub': ['When does your memory work best? Every answer is compared with what was expected for that card, so easy and hard cards count fairly.', 'Wann arbeitet dein Gedächtnis am besten? Jede Antwort wird mit dem verglichen, was für diese Karte zu erwarten war. So zählen leichte und schwere Karten fair.', 'Quando la tua memoria rende di più? Ogni risposta è confrontata con ciò che ci si aspettava per quella carta, così facili e difficili contano in modo equo.'],
		'deck': ['Deck', 'Deck', 'Mazzo'],
		'alldecks': ['All decks', 'Alle Decks', 'Tutti i mazzi'],
		'loading': ['Winding the clock…', 'Die Uhr wird aufgezogen …', 'Sto caricando l’orologio…'],
		'failed': ['The clock could not be loaded. Check your connection and try again.', 'Die Uhr konnte nicht geladen werden. Prüfe die Verbindung und versuche es erneut.', 'Non è stato possibile caricare l’orologio. Controlla la connessione e riprova.'],
		'retry': ['Try again', 'Erneut versuchen', 'Riprova'],
		'pts': ['{n} points', '{n} Punkte', '{n} punti'],
		'clock.aria': ['Clock of 24 hours. Petals outwards mean better recall than your usual, inwards worse. Use the arrow keys to walk through the hours.', 'Uhr mit 24 Stunden. Blätter nach außen bedeuten besseres Erinnern als sonst, nach innen schlechteres. Mit den Pfeiltasten gehst du durch die Stunden.', 'Orologio di 24 ore. Petali verso l’esterno indicano un ricordo migliore del solito, verso l’interno peggiore. Usa le frecce per scorrere le ore.'],
		'hour.aria': ['{h}: {n} memory tests, {l}', '{h}: {n} Gedächtnistests, {l}', '{h}: {n} prove di memoria, {l}'],
		'hour.none': ['{h}: no memory tests', '{h}: keine Gedächtnistests', '{h}: nessuna prova di memoria'],
		'legend.up': ['better than your usual', 'besser als sonst', 'meglio del solito'],
		'legend.down': ['weaker', 'schwächer', 'peggio'],
		'legend.ring': ['outer ring: how much you study at that hour', 'äußerer Ring: wie viel du zu dieser Stunde lernst', 'anello esterno: quanto studi a quell’ora'],
		'center.best': ['strongest', 'am stärksten', 'il momento migliore'],
		'center.even': ['Steady', 'Gleichmäßig', 'Costante'],
		'center.even2': ['all day long', 'den ganzen Tag', 'tutto il giorno'],
		'center.tests': ['memory tests', 'Gedächtnistests', 'prove di memoria'],
		'best.eyebrow': ['Your strongest hours', 'Deine stärksten Stunden', 'Le tue ore migliori'],
		'best.lift': ['{n} points above your other hours', '{n} Punkte über deinen anderen Stunden', '{n} punti sopra le altre ore'],
		'best.proof': ['In {n} memory tests at these hours you recalled {a}, where {e} was expected. At all other hours: {b}, where {f} was expected.', 'In {n} Gedächtnistests zu diesen Stunden hast du {a} gewusst, erwartet waren {e}. Zu allen anderen Stunden: {b}, erwartet waren {f}.', 'In {n} prove di memoria in queste ore hai ricordato il {a}, quando ci si aspettava il {e}. In tutte le altre ore: {b}, quando ci si aspettava il {f}.'],
		'sure.clear': ['Clear pattern', 'Deutliches Muster', 'Andamento chiaro'],
		'sure.tendency': ['A tendency, not proof yet', 'Eine Tendenz, noch kein Beweis', 'Una tendenza, non ancora una prova'],
		'worst.line': ['Weakest: {w}, {n} points below your other hours ({s}).', 'Am schwächsten: {w}, {n} Punkte unter deinen anderen Stunden ({s}).', 'Più deboli: {w}, {n} punti sotto le altre ore ({s}).'],
		'even.eyebrow': ['What your answers say', 'Was deine Antworten sagen', 'Cosa dicono le tue risposte'],
		'even.title': ['The time of day makes no measurable difference for you', 'Die Tageszeit macht bei dir keinen messbaren Unterschied', 'L’ora del giorno per te non fa una differenza misurabile'],
		'even.text': ['No three-hour window stands out from the rest. Study whenever it suits you: regular beats perfect timing.', 'Kein Drei-Stunden-Fenster hebt sich ab. Lerne, wann es dir passt: Regelmäßig schlägt den perfekten Zeitpunkt.', 'Nessuna fascia di tre ore si distingue. Studia quando ti va: la costanza conta più dell’orario perfetto.'],
		'thin.title': ['Your clock is still learning you', 'Deine Uhr lernt dich noch kennen', 'Il tuo orologio ti sta ancora conoscendo'],
		'thin.text': ['{n} of {m} memory tests collected. A memory test is a card you see again after at least half a day. Until then no hour is called good or bad.', '{n} von {m} Gedächtnistests gesammelt. Ein Gedächtnistest ist eine Karte, die du nach mindestens einem halben Tag wiedersiehst. Bis dahin gilt keine Stunde als gut oder schlecht.', '{n} prove di memoria su {m} raccolte. Una prova di memoria è una carta che rivedi dopo almeno mezza giornata. Fino ad allora nessuna ora è giudicata buona o cattiva.'],
		'none.title': ['No memory tests yet', 'Noch keine Gedächtnistests', 'Ancora nessuna prova di memoria'],
		'progress': ['Memory tests collected', 'Gesammelte Gedächtnistests', 'Prove di memoria raccolte'],
		'review': ['Review now', 'Jetzt wiederholen', 'Ripassa ora'],
		'remind': ['Remind me at {t}', 'Erinnere mich um {t}', 'Ricordamelo alle {t}'],
		'reminded': ['Reminder set for {t}. You are notified when cards are due and you have not reviewed yet that day.', 'Erinnerung für {t} gesetzt. Du wirst benachrichtigt, wenn Karten fällig sind und du an dem Tag noch nichts wiederholt hast.', 'Promemoria impostato alle {t}. Ricevi un avviso se ci sono carte in scadenza e quel giorno non hai ancora ripassato.'],
		'remindfail': ['The reminder could not be saved.', 'Die Erinnerung konnte nicht gespeichert werden.', 'Non è stato possibile salvare il promemoria.'],
		'h.tests': ['Memory tests', 'Gedächtnistests', 'Prove di memoria'],
		'h.recalled': ['Recalled', 'Gewusst', 'Ricordate'],
		'h.expected': ['Expected', 'Erwartet', 'Atteso'],
		'h.time': ['Typical answer', 'Typische Antwort', 'Risposta tipica'],
		'secs': ['{n} s', '{n} s', '{n} s'],
		'h.empty': ['No memory test at this hour yet.', 'Zu dieser Stunde noch kein Gedächtnistest.', 'Ancora nessuna prova di memoria a quest’ora.'],
		'h.recent': ['Latest answers at this hour', 'Letzte Antworten zu dieser Stunde', 'Ultime risposte a quest’ora'],
		'hit': ['recalled', 'gewusst', 'ricordata'],
		'miss': ['forgotten', 'vergessen', 'dimenticata'],
		'ans.meta': ['{d}, {t} · expected {e}', '{d}, {t} · erwartet {e}', '{d}, {t} · atteso {e}'],
		'sit.title': ['How long should you sit?', 'Wie lange solltest du am Stück lernen?', 'Quanto conviene studiare di seguito?'],
		'sit.drop': ['After about {n} cards in a row, your recall drops', 'Nach etwa {n} Karten am Stück lässt dein Erinnern nach', 'Dopo circa {n} carte di fila il ricordo cala'],
		'sit.proof': ['Later cards: {a} recalled where {e} was expected ({n} tests). Earlier cards: {b} where {f} was expected. A short break helps you find out whether it is tiredness.', 'Spätere Karten: {a} gewusst, erwartet waren {e} ({n} Tests). Frühere Karten: {b}, erwartet waren {f}. Mit einer kurzen Pause findest du heraus, ob es Müdigkeit ist.', 'Carte successive: {a} ricordate, attese {e} ({n} prove). Carte iniziali: {b}, attese {f}. Con una breve pausa scopri se è stanchezza.'],
		'sit.none': ['No measurable drop up to card {n}', 'Bis Karte {n} kein messbares Nachlassen', 'Nessun calo misurabile fino alla carta {n}'],
		'sit.none.x': ['Your recall holds up over the lengths you have studied so far.', 'Dein Erinnern bleibt bei den bisherigen Lernlängen stabil.', 'Il ricordo regge per le durate che hai studiato finora.'],
		'sit.short': ['Not enough long sittings to tell yet', 'Noch zu wenige längere Sitzungen für eine Aussage', 'Ancora troppo poche sessioni lunghe per dirlo'],
		'sit.short.x': ['This needs at least {n} memory tests from later in a sitting.', 'Dafür braucht es mindestens {n} Gedächtnistests aus dem späteren Teil von Sitzungen.', 'Servono almeno {n} prove di memoria dalla parte finale delle sessioni.'],
		'sit.cards': ['Cards {r} of a sitting', 'Karten {r} einer Sitzung', 'Carte {r} di una sessione'],
		'sit.n': ['{n} tests', '{n} Tests', '{n} prove'],
		'sit.one': ['1 test', '1 Test', '1 prova'],
		'table': ['All hours as a table', 'Alle Stunden als Tabelle', 'Tutte le ore in tabella'],
		'th.hour': ['Hour', 'Stunde', 'Ora'],
		'th.answers': ['Answers', 'Antworten', 'Risposte'],
		'th.lift': ['Against your usual', 'Gegenüber sonst', 'Rispetto al solito'],
		'how': ['How this is measured', 'So wird gemessen', 'Come si misura'],
		'how.1': ['Only your own answers of the last 12 months are used. Nobody else sees this page, and nobody is compared with you.', 'Es zählen nur deine eigenen Antworten der letzten 12 Monate. Niemand sonst sieht diese Seite, und du wirst mit niemandem verglichen.', 'Contano solo le tue risposte degli ultimi 12 mesi. Nessun altro vede questa pagina e non sei confrontato con nessuno.'],
		'how.scale': ['The longer a petal, the further that hour is from your usual.', 'Je länger ein Blatt, desto weiter weicht diese Stunde von deinem Üblichen ab.', 'Più lungo è il petalo, più quell’ora si allontana dal tuo solito.'],
		'how.2': ['For each memory test FSRS says how likely you were to know the card. Recalled minus expected, compared with your other hours, gives the points. “Hard”, “Good” and “Easy” count as recalled.', 'Zu jedem Gedächtnistest sagt FSRS, wie wahrscheinlich du die Karte wusstest. Gewusst minus erwartet, verglichen mit deinen anderen Stunden, ergibt die Punkte. „Schwer“, „Gut“ und „Einfach“ zählen als gewusst.', 'Per ogni prova FSRS indica quanto era probabile che ricordassi la carta. Ricordate meno attese, rispetto alle altre ore, dà i punti. «Difficile», «Bene» e «Facile» contano come ricordate.'],
		'how.3': ['A pattern is only named from {m} tests, with at least {g} on each side. It shows what happened together, not what caused it.', 'Ein Muster wird erst ab {m} Tests genannt, mit mindestens {g} auf jeder Seite. Es zeigt, was zusammen auftrat, nicht die Ursache.', 'Un andamento è indicato solo da {m} prove, con almeno {g} per parte. Mostra cosa è accaduto insieme, non la causa.'],
		'how.sync': ['{n} answers that were uploaded later from offline use are left out, because their real time is unknown.', '{n} später aus der Offline-Nutzung hochgeladene Antworten bleiben außen vor, weil ihre echte Uhrzeit unbekannt ist.', '{n} risposte caricate in seguito dall’uso offline sono escluse, perché l’ora reale non è nota.'],
		'foot': ['Based on {n} memory tests on {d} days, times in {z}.', 'Grundlage: {n} Gedächtnistests an {d} Tagen, Uhrzeiten in {z}.', 'Basato su {n} prove di memoria in {d} giorni, orari in {z}.']
	};

	function li() { var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'de'; return l === 'en' ? 0 : l === 'it' ? 2 : 1; }
	function xt(k, v) {
		var r = TT[k];
		var s = r ? (r[li()] || r[1]) : k;
		if (v) { Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(String(v[x])); }); }
		return s;
	}

	/* ------------------------------------------------------------ pure helpers */

	function pad(h) { return (h < 10 ? '0' : '') + h; }
	function span(from, to) { return pad(from) + ':00–' + pad(to) + ':00'; }
	function signed(n) { var v = Math.round(n); return (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v); }
	function pct(x) { return x === null || x === undefined ? '–' : Math.round(x * 100) + ' %'; }
	/* Point on the dial: hour 0 is at the top, clockwise. */
	function point(c, r, hour) {
		var a = hour / 24 * 2 * Math.PI - Math.PI / 2;
		return [+(c + r * Math.cos(a)).toFixed(2), +(c + r * Math.sin(a)).toFixed(2)];
	}
	function sector(c, r0, r1, from, to) {
		var a = point(c, r1, from), b = point(c, r1, to), d = point(c, r0, to), e = point(c, r0, from);
		var large = (to - from + 24) % 24 > 12 ? 1 : 0;
		return 'M' + a + 'A' + r1 + ' ' + r1 + ' 0 ' + large + ' 1 ' + b + 'L' + d + 'A' + r0 + ' ' + r0 + ' 0 ' + large + ' 0 ' + e + 'Z';
	}
	/* Length of a petal: the strongest hours fill the dial (at least 6 points for that, so noise stays
	 * small); a studied hour is never invisible. */
	function reach(lift, max, scale) {
		var v = Math.max(-1, Math.min(1, (lift || 0) / (scale || 15))) * max;
		return Math.abs(v) < 3 ? (v < 0 ? -3 : 3) : +v.toFixed(2);
	}
	function weight(n) { return +(0.35 + 0.65 * Math.min(1, n / 15)).toFixed(2); }

	/* ------------------------------------------------------------------ dial */

	var C = 220, BASE = 128, AMP = 48;

	function dial(d) {
		var max = d.hours.reduce(function (m, h) { return Math.max(m, h.all); }, 0);
		var judged = d.status === 'ok';
		/* one freak hour must not flatten all others: the third strongest sets the scale */
		var lifts = d.hours.filter(function (h) { return h.n >= 10; }).map(function (h) { return Math.abs(h.lift); }).sort(function (a, b) { return b - a; });
		var scale = Math.max(6, lifts[Math.min(2, lifts.length - 1)] || 0);
		var out = ['<svg class="rc-mc-dial" viewBox="0 0 440 440" role="group" aria-label="' + esc(xt('clock.aria')) + '">'];
		out.push('<defs>' + [['up', 'var(--rc-accent)', '#34d3c0', '#6d5ae6'], ['down', 'var(--rc-hard)', '#f59e0b', '#e0475b']].map(function (g) {
			/* user-space gradients centred on the dial: the colour deepens with the distance from the usual */
			var up = g[0] === 'up';
			return '<radialGradient id="rc-mc-' + g[0] + '" gradientUnits="userSpaceOnUse" cx="220" cy="220" r="176">' +
				'<stop offset="' + (up ? 0.72 : 0.46) + '" stop-color="' + (up ? g[1] : g[3]) + '"/>' +
				'<stop offset="' + (up ? 1 : 0.73) + '" stop-color="' + (up ? g[2] : g[1]) + '"/></radialGradient>';
		}).join('') + '</defs>');
		out.push('<path class="rc-mc-night" d="' + sector(C, 76, 180, 21, 6) + '"/>');
		out.push('<circle class="rc-mc-base" cx="220" cy="220" r="' + BASE + '"/>');
		out.push('<circle class="rc-mc-rim" cx="220" cy="220" r="' + (BASE + AMP) + '"/><circle class="rc-mc-rim" cx="220" cy="220" r="' + (BASE - AMP) + '"/>');
		for (var h = 0; h < 24; h++) {
			var bin = d.hours[h];
			var share = max ? bin.all / max : 0;
			out.push('<path class="rc-mc-ring" style="opacity:' + (bin.all ? (0.2 + 0.8 * share).toFixed(2) : 0.08) + '" d="' + sector(C, 184, 191, h + 0.06, h + 0.94) + '"/>');
		}
		['best', 'worst'].forEach(function (k) {
			var w = d[k];
			if (w && w.level !== 'none') {
				out.push('<path class="rc-mc-win rc-mc-win--' + k + ' is-' + w.level + '" d="' + sector(C, 179, 182, w.from, w.to) + '"/>');
			}
		});
		out.push('<g class="rc-mc-petals">');
		for (h = 0; h < 24; h++) {
			bin = d.hours[h];
			if (judged && bin.n > 0) {
				var v = reach(bin.lift, AMP, scale);
				out.push('<path class="rc-mc-petal ' + (v > 0 ? 'is-up' : 'is-down') + '" style="opacity:' + weight(bin.n) + '" d="' +
					sector(C, Math.min(BASE, BASE + v), Math.max(BASE, BASE + v), h + 0.05, h + 0.95) + '"/>');
			} else {
				var p = point(C, BASE, h + 0.5);
				out.push('<circle class="rc-mc-dot' + (bin.n > 0 ? ' is-on' : '') + '" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (bin.n > 0 ? Math.min(8, 2.5 + Math.sqrt(bin.n)).toFixed(1) : 2) + '"/>');
			}
		}
		out.push('</g>');
		[0, 3, 6, 9, 12, 15, 18, 21].forEach(function (hh) {
			var p = point(C, 207, hh);
			out.push('<text class="rc-mc-hl" x="' + p[0] + '" y="' + p[1] + '">' + hh + '</text>');
		});
		/* moon at midnight, sun at noon, inside the dial */
		out.push('<path class="rc-mc-moon" d="M217 148a8 8 0 1 0 7 11 7 7 0 0 1-7-11z"/>');
		out.push('<g class="rc-mc-sun"><circle cx="220" cy="283" r="4.5"/><path d="M220 274v-3M220 292v3M211 283h-3M229 283h3M214 277l-2-2M226 289l2 2M226 277l2-2M214 289l-2 2"/></g>');
		var best = d.best && d.best.level !== 'none' ? d.best : null;
		var lines = best ? [xt('center.best'), pad(best.from) + '–' + pad(best.to), xt('pts', { n: signed(best.lift) })]
			: judged ? ['', xt('center.even'), xt('center.even2')]
				: ['', d.tests + ' / ' + d.needed, xt('center.tests')];
		out.push('<g class="rc-mc-center" aria-hidden="true"><text x="220" y="196" class="rc-mc-c1">' + esc(lines[0]) + '</text>' +
			'<text x="220" y="228" class="rc-mc-c2">' + esc(lines[1]) + '</text><text x="220" y="250" class="rc-mc-c1">' + esc(lines[2]) + '</text></g>');
		for (h = 0; h < 24; h++) {
			bin = d.hours[h];
			var label = bin.n ? xt('hour.aria', { h: span(h, (h + 1) % 24), n: bin.n, l: judged ? xt('pts', { n: signed(bin.lift) }) : pct(bin.recalled) })
				: xt('hour.none', { h: span(h, (h + 1) % 24) });
			out.push('<path class="rc-mc-hit" data-h="' + h + '" role="button" tabindex="-1" aria-pressed="false" aria-label="' + esc(label) + '" d="' + sector(C, 76, 196, h, h + 1) + '"/>');
		}
		out.push('</svg>');
		return out.join('');
	}

	/* ---------------------------------------------------------------- panels */

	function verdict(d) {
		var chip = function (level) { return '<span class="rc-mc-chip rc-mc-chip--' + level + '">' + esc(xt('sure.' + level)) + '</span>'; };
		if (d.status !== 'ok') {
			var share = Math.min(100, Math.round(d.tests / d.needed * 100));
			return '<h2>' + esc(xt(d.tests ? 'thin.title' : 'none.title')) + '</h2>' +
				'<p>' + esc(xt('thin.text', { n: d.tests, m: d.needed })) + '</p>' +
				'<div class="rc-mc-progress" role="progressbar" aria-label="' + esc(xt('progress')) + '" aria-valuemin="0" aria-valuemax="' + d.needed + '" aria-valuenow="' + d.tests + '"><i style="width:' + share + '%"></i></div>' +
				'<div class="rc-mc-do"><a class="rc-btn rc-btn--primary" href="#/review">' + esc(xt('review')) + '</a></div>';
		}
		var b = d.best, w = d.worst, weak = '';
		if (w && w.level !== 'none') {
			weak = '<p class="rc-mc-weak">' + esc(xt('worst.line', { w: span(w.from, w.to), n: Math.abs(Math.round(w.lift)), s: xt('sure.' + w.level) })) + '</p>';
		}
		if (!b || b.level === 'none') {
			return '<p class="rc-mc-eyebrow">' + esc(xt('even.eyebrow')) + '</p><h2>' + esc(xt('even.title')) + '</h2><p>' + esc(xt('even.text')) + '</p>' + weak +
				'<div class="rc-mc-do"><a class="rc-btn rc-btn--primary" href="#/review">' + esc(xt('review')) + '</a></div>';
		}
		var time = pad(b.from) + ':00';
		return '<p class="rc-mc-eyebrow">' + esc(xt('best.eyebrow')) + '</p>' +
			'<h2 class="rc-mc-big">' + esc(span(b.from, b.to)) + '</h2>' +
			'<p class="rc-mc-lift">' + esc(xt('best.lift', { n: signed(b.lift) })) + '</p>' + chip(b.level) +
			'<p class="rc-mc-proof">' + esc(xt('best.proof', { n: b.n, a: pct(b.recalled), e: pct(b.expected), b: pct(b.restRecalled), f: pct(b.restExpected) })) + '</p>' + weak +
			'<div class="rc-mc-do"><button type="button" class="rc-btn rc-btn--primary" data-remind="' + time + '">' + RC.icon('clock', 17) + '<span>' + esc(xt('remind', { t: time })) + '</span></button>' +
			'<a class="rc-btn" href="#/review">' + esc(xt('review')) + '</a></div><p class="rc-mc-said" role="status"></p>';
	}

	function detail(d, h) {
		var bin = d.hours[h];
		var head = '<div class="rc-mc-hhead"><button type="button" class="rc-mc-step" data-step="-1" aria-label="' + esc(span((h + 23) % 24, h)) + '">' + RC.icon('back', 18) + '</button>' +
			'<h2>' + esc(span(h, (h + 1) % 24)) + '</h2>' +
			'<button type="button" class="rc-mc-step" data-step="1" aria-label="' + esc(span((h + 1) % 24, (h + 2) % 24)) + '">' + RC.icon('arrow', 18) + '</button></div>';
		if (!bin.n) {
			return head + '<p class="rc-mc-muted">' + esc(xt('h.empty')) + '</p>';
		}
		var facts = [['h.tests', bin.n], ['h.recalled', pct(bin.recalled)], ['h.expected', pct(bin.expected)], ['h.time', bin.seconds === null ? '–' : xt('secs', { n: bin.seconds })]];
		var list = bin.recent.map(function (a) {
			var href = '#/deck/' + Number(a.deck) + (a.edit ? '/edit?card=' + Number(a.card) : '');
			return '<li class="' + (a.hit ? 'is-hit' : 'is-miss') + '"><a href="' + href + '"><i aria-hidden="true">' + (a.hit ? '✓' : '✕') + '</i>' +
				'<span><b>' + esc(a.front) + '</b><small>' + esc(xt(a.hit ? 'hit' : 'miss') + ' · ' + xt('ans.meta', { d: day(a.date), t: a.time, e: pct(a.expected) })) + '</small></span></a></li>';
		}).join('');
		return head + '<dl class="rc-mc-facts">' + facts.map(function (f) { return '<div><dt>' + esc(xt(f[0])) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl>' +
			(list ? '<h3>' + esc(xt('h.recent')) + '</h3><ul class="rc-mc-answers">' + list + '</ul>' : '');
	}

	function day(iso) {
		var p = String(iso).split('-');
		var date = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
		try { return date.toLocaleDateString(['en-GB', 'de-DE', 'it-IT'][li()], { day: 'numeric', month: 'short', timeZone: 'UTC' }); } catch (e) { return iso; }
	}

	function sittings(d) {
		var f = d.fade, head, text;
		if (d.status !== 'ok') { return ''; }
		if (f && (f.level === 'clear' || f.level === 'tendency')) {
			head = xt('sit.drop', { n: f.after });
			text = xt('sit.proof', { a: pct(f.recalled), e: pct(f.expected), n: f.n, b: pct(f.restRecalled), f: pct(f.restExpected) }) + ' (' + xt('sure.' + f.level) + ')';
		} else if (f && f.level === 'none') {
			head = xt('sit.none', { n: f.reached }); text = xt('sit.none.x');
		} else {
			head = xt('sit.short'); text = xt('sit.short.x', { n: 30 });
		}
		var cols = d.stretches.map(function (s) {
			var range = s.to ? s.from + '–' + s.to : s.from + '+';
			var v = s.n ? Math.max(-1, Math.min(1, s.lift / 15)) : 0;
			var late = f && f.after !== null && f.after !== undefined && s.from > f.after;
			return '<li class="' + (s.n ? '' : 'is-empty ') + (late ? 'is-late' : '') + '" aria-label="' + esc(xt('sit.cards', { r: range }) + ': ' + (s.n ? xt('pts', { n: signed(s.lift) }) + ', ' : '') + (s.n === 1 ? xt('sit.one') : xt('sit.n', { n: s.n }))) + '">' +
				'<span class="rc-mc-val" aria-hidden="true">' + (s.n ? signed(s.lift) : '–') + '</span>' +
				'<span class="rc-mc-track" aria-hidden="true"><i class="' + (v >= 0 ? 'is-up' : 'is-down') + '" style="height:' + (s.n ? Math.max(3, Math.abs(v) * 50).toFixed(1) : 0) + '%;opacity:' + weight(s.n) + '"></i></span>' +
				'<b aria-hidden="true">' + range + '</b><small aria-hidden="true">' + esc(s.n === 1 ? xt('sit.one') : xt('sit.n', { n: s.n })) + '</small></li>';
		}).join('');
		return '<section class="rc-mc-card rc-mc-sit"><p class="rc-mc-eyebrow">' + esc(xt('sit.title')) + '</p><h2>' + esc(head) + '</h2><p class="rc-mc-muted">' + esc(text) + '</p><ul class="rc-mc-bars">' + cols + '</ul></section>';
	}

	function more(d) {
		var rows = d.hours.filter(function (h) { return h.all > 0; }).map(function (h) {
			return '<tr><th scope="row">' + esc(span(h.hour, (h.hour + 1) % 24)) + '</th><td>' + h.all + '</td><td>' + h.n + '</td><td>' + pct(h.recalled) + '</td><td>' + pct(h.expected) + '</td>' +
				'<td>' + (d.status === 'ok' && h.n ? signed(h.lift) : '–') + '</td></tr>';
		}).join('');
		return (rows ? '<details class="rc-mc-card rc-mc-more"><summary>' + esc(xt('table')) + '</summary><div class="rc-mc-scroll"><table><thead><tr>' +
			['th.hour', 'th.answers', 'h.tests', 'h.recalled', 'h.expected', 'th.lift'].map(function (k) { return '<th scope="col">' + esc(xt(k)) + '</th>'; }).join('') +
			'</tr></thead><tbody>' + rows + '</tbody></table></div></details>' : '') +
			'<details class="rc-mc-card rc-mc-more"><summary>' + esc(xt('how')) + '</summary><p>' + esc(xt('how.1')) + '</p><p>' + esc(xt('how.2')) + ' ' + esc(xt('how.scale')) + '</p><p>' + esc(xt('how.3', { m: d.needed, g: 30 })) + '</p>' +
			(d.skippedSynced ? '<p>' + esc(xt('how.sync', { n: d.skippedSynced })) + '</p>' : '') + '</details>' +
			'<p class="rc-mc-foot">' + esc(xt('foot', { n: d.tests, d: d.days, z: d.timezone })) + '</p>';
	}

	/* ------------------------------------------------------------------ view */

	function startHour(d) {
		if (d.best && d.best.level !== 'none') { return d.best.from; }
		var top = 0;
		d.hours.forEach(function (h) { if (h.n > d.hours[top].n || (h.n === d.hours[top].n && h.all > d.hours[top].all)) { top = h.hour; } });
		return top;
	}

	function paint(body, d) {
		body.innerHTML =
			'<section class="rc-mc-card rc-mc-hero rc-mc-hero--' + d.status + '"><div class="rc-mc-face">' + dial(d) +
			'<p class="rc-mc-legend">' + (d.status === 'ok' ? '<span class="is-up">' + esc(xt('legend.up')) + '</span><span class="is-down">' + esc(xt('legend.down')) + '</span>' : '') +
			'<span class="is-ring">' + esc(xt('legend.ring')) + '</span></p></div>' +
			'<div class="rc-mc-verdict">' + verdict(d) + '</div></section>' +
			'<div class="rc-mc-under"' + (d.status === 'nodata' ? ' hidden' : '') + '><section class="rc-mc-card rc-mc-hour" aria-live="polite"></section>' + sittings(d) + '</div>' + more(d);

		var svg = body.querySelector('.rc-mc-dial');
		var box = body.querySelector('.rc-mc-hour');
		var hits = svg.querySelectorAll('.rc-mc-hit');
		var current = startHour(d);
		function select(h, focus) {
			current = (h + 24) % 24;
			Array.prototype.forEach.call(hits, function (p, i) {
				p.setAttribute('tabindex', i === current ? '0' : '-1');
				p.setAttribute('aria-pressed', i === current ? 'true' : 'false');
				p.classList.toggle('is-on', i === current);
			});
			box.innerHTML = detail(d, current);
			Array.prototype.forEach.call(box.querySelectorAll('[data-step]'), function (b) {
				b.addEventListener('click', function () {
					var step = b.getAttribute('data-step');
					select(current + Number(step));
					box.querySelector('[data-step="' + step + '"]').focus({ preventScroll: true });
				});
			});
			if (focus) { hits[current].focus({ preventScroll: true }); }
		}
		if (d.status === 'nodata') {
			svg.querySelectorAll('.rc-mc-hit').forEach(function (p) { p.remove(); });
		} else {
			select(current);
		}
		svg.addEventListener('click', function (e) {
			var h = e.target.getAttribute('data-h');
			if (h !== null) { select(Number(h)); }
		});
		svg.addEventListener('keydown', function (e) {
			var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
			if (step) { e.preventDefault(); select(current + step, true); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(current); }
		});
		var remind = body.querySelector('[data-remind]');
		if (remind) {
			remind.addEventListener('click', function () {
				var time = remind.getAttribute('data-remind');
				var said = body.querySelector('.rc-mc-said');
				remind.disabled = true;
				RC.api.post('/api/settings', { reminder: true, reminderTime: time }).then(function () {
					said.textContent = xt('reminded', { t: time });
				}).catch(function () {
					remind.disabled = false;
					said.textContent = xt('remindfail');
				});
			});
		}
	}

	function view(main, route, params, ctx) {
		var wanted = Number((route.query && route.query.deck) || 0);
		if (!wanted) { wanted = Number(RC.storage.get(KEY, 0)) || 0; }
		main.innerHTML = '<div class="rc-mc"><header class="rc-mc-head"><div><h1>' + RC.icon('dial', 26) + '<span>' + esc(xt('title')) + '</span></h1>' +
			'<p class="rc-mc-muted">' + esc(xt('sub')) + '</p></div>' +
			'<label class="rc-mc-pick"><span>' + esc(xt('deck')) + '</span><select><option value="0">' + esc(xt('alldecks')) + '</option></select></label></header>' +
			'<div class="rc-mc-body"></div></div>';
		var sel = main.querySelector('select');
		var body = main.querySelector('.rc-mc-body');
		var seq = 0;
		var zone = '';
		try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { zone = ''; }

		function load() {
			var mine = ++seq;
			var id = Number(sel.value) || 0;
			RC.storage.set(KEY, id);
			body.innerHTML = '<p class="rc-mc-wait" role="status">' + esc(xt('loading')) + '</p>';
			main.setAttribute('aria-busy', 'true');
			return RC.api.get('/api/clock?deck=' + id + '&tz=' + encodeURIComponent(zone), { silent: true }).then(function (d) {
				if (!ctx.alive() || mine !== seq) { return; }
				paint(body, d);
				main.removeAttribute('aria-busy');
			}).catch(function () {
				if (!ctx.alive() || mine !== seq) { return; }
				body.innerHTML = '<div class="rc-mc-wait"><p>' + esc(xt('failed')) + '</p><button type="button" class="rc-btn">' + esc(xt('retry')) + '</button></div>';
				body.querySelector('button').addEventListener('click', load);
				main.removeAttribute('aria-busy');
			});
		}

		return RC.api.get('/api/decks', { silent: true }).catch(function () { return []; }).then(function (decks) {
			if (!ctx.alive()) { return; }
			var rows = (Array.isArray(decks) ? decks : (decks && decks.decks) || []).filter(function (x) { return x && !(x.deletedAt || x.deleted_at); });
			sel.insertAdjacentHTML('beforeend', rows.map(function (x) { return '<option value="' + Number(x.id) + '">' + esc(x.title || '') + '</option>'; }).join(''));
			if (rows.some(function (x) { return Number(x.id) === wanted; })) { sel.value = String(wanted); }
			sel.addEventListener('change', load);
			return load();
		});
	}

	RC.clock = { view: view, TT: TT, _pure: { dial: dial, span: span, signed: signed, point: point, sector: sector, reach: reach, weight: weight } };
})();
