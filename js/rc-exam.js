/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — Exam Runway ("Pista d'esame"): pick a deck and a target date and
 * the app simulates the days in between with the real FSRS-6 model: how much
 * of the deck you would still remember on the morning of the exam, the
 * smallest daily pace of new cards that gets you there, the total work in
 * reviews and minutes, and the peak day. Computed on the server from the
 * learner's own card states; nothing is stored.
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.core || RC.exam) {
		return;
	}
	var esc = RC.esc;
	var KEY = 'rc.exam.v1';

	var TT = {
		'title': ['Exam Runway', 'Prüfungs-Rampe', 'Pista d’esame'],
		'sub': ['Pick a date. Recall plays the days forwards with the same FSRS brain that schedules your reviews — and tells you whether you will be ready, and at what pace.', 'Wähle ein Datum. Recall spielt die Tage mit demselben FSRS-Modell nach vorn, das deine Wiederholungen plant — und sagt dir, ob du bereit bist und in welchem Tempo.', 'Scegli una data. Recall simula i giorni in avanti con lo stesso modello FSRS dei ripassi — e ti dice se sarai pronto e a che ritmo.'],
		'deck': ['Deck', 'Deck', 'Mazzo'],
		'date': ['Exam date', 'Prüfungsdatum', 'Data dell’esame'],
		'retention': ['How much must you remember?', 'Wie viel musst du können?', 'Quanto devi ricordare?'],
		'loading': ['Simulating your days…', 'Simuliere deine Tage…', 'Simulo i tuoi giorni…'],
		'nodata': ['This deck has no cards yet. Add some cards first — then the runway makes sense.', 'Dieses Deck hat noch keine Karten. Füge zuerst Karten hinzu — dann lohnt sich die Rampe.', 'Questo mazzo non ha ancora carte. Aggiungine prima — poi la pista ha senso.'],
		'invalid': ['That date is in the past (or more than a year away). Pick a day in the next twelve months.', 'Dieses Datum liegt in der Vergangenheit (oder über einem Jahr). Wähle einen Tag in den nächsten zwölf Monaten.', 'Quella data è passata (o a più di un anno). Scegli un giorno nei prossimi dodici mesi.'],
		'memory': ['{n}% of the deck remembered', '{n}% des Decks erinnert', '{n}% del mazzo ricordato'],
		'onDate': ['on the morning of {date}', 'am Morgen des {date}', 'la mattina del {date}'],
		'daysLeft': ['{n} days to go', 'Noch {n} Tage', 'Mancano {n} giorni'],
		'verdict.ready': ['You are on the runway', 'Du bist auf der Rampe', 'Sei in pista'],
		'verdict.tight': ['Tight, but doable', 'Knapp, aber machbar', 'Stretto, ma fattibile'],
		'verdict.unrealistic': ['Not realistic — move the date or lower the target', 'Nicht realistisch — Datum verschieben oder Ziel senken', 'Non realistico — sposta la data o abbassa il traguardo'],
		'doNothing': ['If you stop now: {n}%', 'Wenn du jetzt aufhörst: {n}%', 'Se ti fermi ora: {n}%'],
		'withPlan': ['With the plan: {n}%', 'Mit dem Plan: {n}%', 'Con il piano: {n}%'],
		'newPerDay': ['New cards per day', 'Neue Karten pro Tag', 'Carte nuove al giorno'],
		'totalReviews': ['Reviews in total', 'Wiederholungen gesamt', 'Ripassi totali'],
		'minutes': ['Focused minutes', 'Fokus-Minuten', 'Minuti di concentrazione'],
		'peak': ['Busiest day', 'Stärkster Tag', 'Giorno più intenso'],
		'finishedBy': ['Deck finished by', 'Deck fertig bis', 'Mazzo completo entro'],
		'chart.memory': ['Memory curve from today to the exam date', 'Gedächtniskurve von heute bis zum Prüfungstag', 'Curva della memoria da oggi all’esame'],
		'chart.work': ['Reviews per day', 'Wiederholungen pro Tag', 'Ripassi al giorno'],
		'startToday': ['Start today', 'Heute starten', 'Inizia oggi'],
		'method': ['Simulated day by day with FSRS-6: due cards reviewed as “Good”, new cards introduced in the morning. About 9 seconds per review. A planning aid, not a promise.', 'Tag für Tag mit FSRS-6 simuliert: Fällige als „Gut“ bewertet, Neue morgens eingeführt. Etwa 9 Sekunden pro Karte. Eine Planungshilfe, kein Versprechen.', 'Simulato giorno per giorno con FSRS-6: scadenze ripassate come “Bene”, carte nuove introdotte la mattina. Circa 9 secondi a ripasso. Un aiuto per pianificare, non una promessa.']
	};
	function li() { var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'de'; return l === 'en' ? 0 : l === 'it' ? 2 : 1; }
	function xt(k, v) {
		var r = TT[k];
		var s = r ? (r[li()] || r[1]) : k;
		if (v) { Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(String(v[x])); }); }
		return s;
	}
	function num(n) { return RC.fmt && RC.fmt.number ? RC.fmt.number(n) : String(n); }
	function pct(n) { return Math.round((Number(n) || 0) * 100); }

	function todayPlus(days) {
		var d = new Date();
		d.setDate(d.getDate() + days);
		return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
	}
	function prefs() {
		try { return JSON.parse(window.localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
	}
	function savePrefs(p) {
		try { window.localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* ignore */ }
	}

	/* Pure geometry helpers (also exercised headlessly). */
	function donutDash(p, r) {
		var c = 2 * Math.PI * r;
		return { c: c.toFixed(1), dash: (c * Math.max(0, Math.min(1, p))).toFixed(1) };
	}
	function curvePoints(days, key, w, h, pad) {
		if (!days.length) { return ''; }
		var max = 0;
		days.forEach(function (d) { if (d[key] > max) { max = d[key]; } });
		if (!max) { max = 1; }
		var iw = w - pad * 2, ih = h - pad * 2;
		return days.map(function (d, i) {
			var x = pad + (days.length === 1 ? iw / 2 : i * iw / (days.length - 1));
			var y = pad + ih - (d[key] / max) * ih;
			return x.toFixed(1) + ',' + y.toFixed(1);
		}).join(' ');
	}

	function verdictChip(v) {
		var cls = v === 'ready' ? 'is-ready' : v === 'tight' ? 'is-tight' : 'is-bad';
		return '<span class="rc-exam-verdict ' + cls + '">' + esc(xt('verdict.' + v)) + '</span>';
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
		var dd = donutDash(d.retention, 34);
		var curve = curvePoints(d.days || [], 'retention', 640, 132, 12);
		var workMax = 1;
		(d.days || []).forEach(function (x) { if (x.reviews > workMax) { workMax = x.reviews; } });
		var bars = (d.days || []).map(function (x) {
			var h = Math.max(5, Math.round(x.reviews / workMax * 100));
			return '<span class="rc-exam-bar" style="height:' + h + '%" title="' + esc(x.day + ': ' + x.reviews) + '"></span>';
		}).join('');

		box.innerHTML =
			'<div class="rc-exam-hero">' +
				'<div class="rc-exam-donut" role="img" aria-label="' + esc(xt('memory', { n: pct(d.retention) }) + ' ' + xt('onDate', { date: d.date || '' })) + '">' +
					'<svg viewBox="0 0 84 84" width="112" height="112" aria-hidden="true">' +
					'<circle class="rc-exam-donut__bg" cx="42" cy="42" r="34"></circle>' +
					'<circle class="rc-exam-donut__fg" cx="42" cy="42" r="34" stroke-dasharray="' + dd.dash + ' ' + dd.c + '"></circle></svg>' +
					'<strong>' + pct(d.retention) + '%</strong>' +
				'</div>' +
				'<div class="rc-exam-hero__txt">' +
					'<h2 class="rc-exam-memory">' + esc(xt('memory', { n: pct(d.retention) })) + ' ' + esc(xt('onDate', { date: d.date || '' })) + '</h2>' +
					'<p class="rc-exam-meta">' + verdictChip(d.verdict) + ' <span>' + esc(xt('daysLeft', { n: num(d.daysLeft) })) + '</span></p>' +
					compareBar(xt('doNothing', { n: pct(d.doNothingRetention) }), d.doNothingRetention, 'is-nothing') +
					compareBar(xt('withPlan', { n: pct(d.retention) }), d.retention, 'is-plan') +
					'<p class="rc-exam-cta"><a class="rc-btn rc-btn--primary" href="#/review/' + Number(d.deckId) + '">🚀 ' + esc(xt('startToday')) + '</a></p>' +
				'</div>' +
			'</div>' +
			'<div class="rc-exam-tiles">' +
				tile('🆕', num(d.recommendedNewPerDay), xt('newPerDay')) +
				tile('🃏', num(d.totalReviews), xt('totalReviews')) +
				tile('⏱️', num(d.minutes), xt('minutes')) +
				tile('📈', num(d.peakReviews), xt('peak') + (d.peakDay ? ' · ' + d.peakDay : '')) +
				(d.finishedDay && d.newCards > 0 ? tile('🏁', esc(d.finishedDay), xt('finishedBy')) : '') +
			'</div>' +
			'<h3 class="rc-h2">' + esc(xt('chart.memory')) + '</h3>' +
			'<svg class="rc-exam-curve" viewBox="0 0 640 132" role="img" aria-label="' + esc(xt('chart.memory')) + '" preserveAspectRatio="none">' +
				'<polyline points="' + curve + '" fill="none" stroke-width="3" stroke-linecap="round" stroke="var(--rc-accent)"></polyline>' +
				'<line x1="12" x2="628" y1="' + (12 + 108 * (1 - (d.targetRetention || 0.9))) + '" y2="' + (12 + 108 * (1 - (d.targetRetention || 0.9))) + '" stroke="var(--rc-hard)" stroke-dasharray="6 5" stroke-width="1.5"></line>' +
			'</svg>' +
			'<h3 class="rc-h2">' + esc(xt('chart.work')) + '</h3>' +
			'<div class="rc-exam-bars" role="img" aria-label="' + esc(xt('chart.work')) + '">' + bars + '</div>' +
			'<p class="rc-sub rc-exam-method">' + esc(xt('method')) + '</p>';
	}
	function compareBar(label, value, cls) {
		return '<div class="rc-exam-cmp"><span>' + esc(label) + '</span>' +
			'<span class="rc-exam-cmpbar ' + cls + '"><i style="width:' + pct(value) + '%"></i></span></div>';
	}
	function tile(icon, value, label) {
		return '<div class="rc-tile rc-exam-tile"><span class="rc-tile__ico">' + icon + '</span>' +
			'<strong class="rc-tile__num">' + value + '</strong><small>' + esc(label) + '</small></div>';
	}

	function view(main, route, params, ctx) {
		var alive = function () { return !ctx || !ctx.alive || ctx.alive(); };
		var p = prefs();
		main.innerHTML =
			'<section class="rc-exam">' +
			'<header class="rc-exam-head"><h1 class="rc-h1">🏁 ' + esc(xt('title')) + '</h1><p class="rc-sub">' + esc(xt('sub')) + '</p></header>' +
			'<div class="rc-exam-controls">' +
				'<label>' + esc(xt('deck')) + ' <select id="rc-exam-deck" aria-label="' + esc(xt('deck')) + '"></select></label>' +
				'<label>' + esc(xt('date')) + ' <input type="date" id="rc-exam-date" min="' + todayPlus(1) + '" value="' + esc(p.date || todayPlus(14)) + '" aria-label="' + esc(xt('date')) + '"></label>' +
				'<fieldset class="rc-exam-ret"><legend>' + esc(xt('retention')) + '</legend>' +
					[0.8, 0.9, 0.95].map(function (v) {
						var on = Math.abs((p.retention || 0.9) - v) < 0.001;
						return '<button type="button" data-ret="' + v + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + Math.round(v * 100) + '%</button>';
					}).join('') +
				'</fieldset>' +
			'</div>' +
			'<div id="rc-exam-result" class="rc-exam-result" aria-live="polite"><p class="rc-sub">' + esc(xt('loading')) + '</p></div>' +
			'</section>';

		var sel = main.querySelector('#rc-exam-deck');
		var dateEl = main.querySelector('#rc-exam-date');
		var result = main.querySelector('#rc-exam-result');
		var retention = Number(p.retention) || 0.9;

		function load() {
			if (!alive()) { return; }
			var deckId = Number(sel.value || 0);
			if (!deckId) { result.innerHTML = '<p class="rc-sub">' + esc(xt('nodata')) + '</p>'; return; }
			result.innerHTML = '<p class="rc-sub">' + esc(xt('loading')) + '</p>';
			var deck = (RC.app && RC.app.state && RC.app.state.decks || []).filter(function (d) { return Number(d.id) === deckId; })[0];
			savePrefs({ deckId: deckId, title: deck ? deck.title : '', date: dateEl.value, retention: retention });
			RC.api.get('/api/exam?deck=' + deckId + '&date=' + encodeURIComponent(dateEl.value) + '&retention=' + retention, { silent: true })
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
			var want = p.deckId || (list[0] && list[0].id) || 0;
			if (list.some(function (d) { return Number(d.id) === Number(want); })) { sel.value = String(want); }
			load();
		}

		var known = (RC.app && RC.app.state && RC.app.state.decks) || [];
		if (known.length) { fillDecks(known); }
		else { RC.api.get('/api/decks', { silent: true }).then(fillDecks).catch(function () { if (alive()) { load(); } }); }

		sel.addEventListener('change', load);
		dateEl.addEventListener('change', load);
		main.querySelectorAll('[data-ret]').forEach(function (b) {
			b.addEventListener('click', function () {
				retention = Number(b.getAttribute('data-ret')) || 0.9;
				main.querySelectorAll('[data-ret]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
				load();
			});
		});
	}

	RC.exam = { view: view, _pure: { donutDash: donutDash, curvePoints: curvePoints } };
})();
