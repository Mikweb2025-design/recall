/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — Memory Garden ("Gedächtnisgarten" / "Giardino della memoria").
 * Calls /api/garden?deck=ID, which returns the learner's own FSRS states and the outlook for
 * the next 90 days, and shows them as a garden (rc-garden-art.js) or as a plain table with the
 * same information. Reviews start through the normal review session.
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.core || !RC.gardenArt || RC.garden) {
		return;
	}
	var A = RC.gardenArt;
	var esc = RC.esc;
	var KEY = 'rc.garden.v1';
	var PAGE = 50;

	/* prettier-ignore */
	var TT = {
		'title': ['Memory Garden', 'Gedächtnisgarten', 'Giardino della memoria'],
		'sub': ['Every card is a plant. It grows as your memory gets stronger and droops as you begin to forget.', 'Jede Karte ist eine Pflanze. Sie wächst, wenn dein Gedächtnis stärker wird, und lässt den Kopf hängen, wenn du zu vergessen beginnst.', 'Ogni carta è una pianta. Cresce quando il ricordo si rafforza e si affloscia quando inizi a dimenticare.'],
		'deck': ['Deck', 'Deck', 'Mazzo'],
		'view': ['View', 'Ansicht', 'Vista'],
		'view.garden': ['Garden', 'Garten', 'Giardino'],
		'view.list': ['List', 'Liste', 'Elenco'],
		'loading': ['The garden is waking up…', 'Der Garten wacht auf …', 'Il giardino si sveglia…'],
		'failed.t': ['The garden could not be loaded', 'Der Garten konnte nicht geladen werden', 'Non è stato possibile caricare il giardino'],
		'failed.x': ['Check your connection and try again.', 'Prüfe die Verbindung und versuche es erneut.', 'Controlla la connessione e riprova.'],
		'retry': ['Try again', 'Erneut versuchen', 'Riprova'],
		'nodecks.t': ['No garden yet', 'Noch kein Garten', 'Ancora nessun giardino'],
		'nodecks.x': ['A garden grows from a deck. Create one or pick a ready-made deck from the library.', 'Ein Garten wächst aus einem Deck. Lege eines an oder nimm ein fertiges aus der Bibliothek.', 'Un giardino nasce da un mazzo. Creane uno o prendine uno pronto dalla biblioteca.'],
		'nodecks.c': ['Go to my decks', 'Zu meinen Decks', 'Vai ai miei mazzi'],
		'nodata.t': ['This bed is still empty', 'Dieses Beet ist noch leer', 'Questa aiuola è ancora vuota'],
		'nodata.x': ['Add cards to the deck: each one is planted here as a seed.', 'Füge dem Deck Karten hinzu: Jede wird hier als Samen gesetzt.', 'Aggiungi carte al mazzo: ognuna viene piantata qui come seme.'],
		'nodata.c': ['Open the deck', 'Deck öffnen', 'Apri il mazzo'],
		'paused.t': ['All cards are paused', 'Alle Karten sind pausiert', 'Tutte le carte sono in pausa'],
		'paused.x': ['Paused cards are not planted. Resume them in the deck to see them grow.', 'Pausierte Karten werden nicht gepflanzt. Setze sie im Deck fort, damit sie wachsen.', 'Le carte in pausa non vengono piantate. Riattivale nel mazzo per vederle crescere.'],
		'of': ['of {n} cards', 'von {n} Karten', 'su {n} carte'],
		'of.one': ['of 1 card', 'von 1 Karte', 'su 1 carta'],
		'expect.now': ['you would probably remember right now', 'wüsstest du jetzt wahrscheinlich', 'le ricorderesti probabilmente adesso'],
		'expect.then': ['you would probably remember on {date}', 'wüsstest du am {date} wahrscheinlich', 'le ricorderesti probabilmente il {date}'],
		'mode': ['What happens next?', 'Wie geht es weiter?', 'Che cosa succede dopo?'],
		'mode.stop': ['If I stop studying', 'Wenn ich aufhöre', 'Se smetto di studiare'],
		'mode.tend': ['If I review every day', 'Wenn ich täglich wiederhole', 'Se ripasso ogni giorno'],
		'mode.n': ['{n} remembered', '{n} gewusst', '{n} ricordate'],
		'day.0': ['Today', 'Heute', 'Oggi'],
		'day.1': ['Tomorrow, {date}', 'Morgen, {date}', 'Domani, {date}'],
		'day.n': ['In {n} days, {date}', 'In {n} Tagen, {date}', 'Tra {n} giorni, {date}'],
		'slider': ['Days from today', 'Tage ab heute', 'Giorni da oggi'],
		'play': ['Let time run', 'Zeit laufen lassen', 'Fai scorrere il tempo'],
		'pause': ['Stop time', 'Zeit anhalten', 'Ferma il tempo'],
		'work': ['That takes about {n} reviews until then.', 'Dafür sind bis dahin etwa {n} Wiederholungen nötig.', 'Servono circa {n} ripassi fino ad allora.'],
		'work.one': ['That takes about 1 review until then.', 'Dafür ist bis dahin etwa 1 Wiederholung nötig.', 'Serve circa 1 ripasso fino ad allora.'],
		'stopnote': ['Nothing is reviewed from today on.', 'Ab heute wird nichts mehr wiederholt.', 'Da oggi non si ripassa più nulla.'],
		'zoom.in': ['Zoom in', 'Vergrößern', 'Ingrandisci'],
		'zoom.out': ['Zoom out', 'Verkleinern', 'Riduci'],
		'canvas': ['Garden of the deck {title}: {list}. Use the arrow keys to walk from plant to plant, or switch to the list.', 'Garten des Decks {title}: {list}. Mit den Pfeiltasten gehst du von Pflanze zu Pflanze, oder du wechselst zur Liste.', 'Giardino del mazzo {title}: {list}. Con le frecce passi da una pianta all’altra, oppure passa all’elenco.'],
		'stage.0': ['Seed', 'Samen', 'Seme'],
		'stage.1': ['Sprout', 'Keimling', 'Germoglio'],
		'stage.2': ['Flower', 'Blume', 'Fiore'],
		'stage.3': ['Bush', 'Strauch', 'Cespuglio'],
		'stage.4': ['Tree', 'Baum', 'Albero'],
		'stages.0': ['Seeds', 'Samen', 'Semi'],
		'stages.1': ['Sprouts', 'Keimlinge', 'Germogli'],
		'stages.2': ['Flowers', 'Blumen', 'Fiori'],
		'stages.3': ['Bushes', 'Sträucher', 'Cespugli'],
		'stages.4': ['Trees', 'Bäume', 'Alberi'],
		'mood.fresh': ['fresh', 'frisch', 'in piena forma'],
		'mood.thirsty': ['starting to wilt', 'leicht welk', 'un po’ appassita'],
		'mood.droopy': ['drooping', 'lässt den Kopf hängen', 'afflosciata'],
		'mood.withered': ['withered', 'verwelkt', 'appassita'],
		'tap.t': ['Tap a plant', 'Tippe auf eine Pflanze', 'Tocca una pianta'],
		'tap.x': ['You will see its card, how likely you are to know it today, and when it wants water.', 'Du siehst ihre Karte, wie wahrscheinlich du sie heute weißt und wann sie Wasser braucht.', 'Vedrai la sua carta, quanto è probabile che la ricordi oggi e quando vuole acqua.'],
		'p.today': ['Chance you know it today', 'Chance, dass du sie heute weißt', 'Probabilità di ricordarla oggi'],
		'p.then': ['On the chosen day', 'Am gewählten Tag', 'Nel giorno scelto'],
		'p.due': ['Next review', 'Nächste Wiederholung', 'Prossimo ripasso'],
		'p.strength': ['Memory strength', 'Gedächtnisstärke', 'Forza del ricordo'],
		'days': ['{n} days', '{n} Tage', '{n} giorni'],
		'days.one': ['1 day', '1 Tag', '1 giorno'],
		'days.less': ['less than a day', 'unter einem Tag', 'meno di un giorno'],
		'due.now': ['due now', 'jetzt fällig', 'da ripassare ora'],
		'due.none': ['not planned yet', 'noch nicht geplant', 'non ancora prevista'],
		'p.lapses': ['Forgotten {n} times. The stake holds it up.', 'Schon {n}-mal vergessen. Der Stab stützt sie.', 'Dimenticata {n} volte. Il tutore la sostiene.'],
		'p.lapses.one': ['Forgotten once. The stake holds it up.', 'Schon einmal vergessen. Der Stab stützt sie.', 'Dimenticata una volta. Il tutore la sostiene.'],
		'p.seed': ['Not learned yet. The first review makes it sprout.', 'Noch nicht gelernt. Die erste Wiederholung lässt sie keimen.', 'Non ancora studiata. Il primo ripasso la fa germogliare.'],
		'p.review': ['Review this card', 'Diese Karte wiederholen', 'Ripassa questa carta'],
		'p.learn': ['Learn this card', 'Diese Karte lernen', 'Studia questa carta'],
		'p.prev': ['Previous plant', 'Vorherige Pflanze', 'Pianta precedente'],
		'p.next': ['Next plant', 'Nächste Pflanze', 'Pianta successiva'],
		'water': ['Water the garden', 'Garten gießen', 'Annaffia il giardino'],
		'water.n': ['{n} plants are thirsty. The most forgotten come first.', '{n} Pflanzen haben Durst. Die am stärksten vergessenen kommen zuerst.', '{n} piante hanno sete. Si parte da quelle più dimenticate.'],
		'water.n.one': ['1 plant is thirsty.', '1 Pflanze hat Durst.', '1 pianta ha sete.'],
		'water.ok': ['Nothing needs water now. Next watering: {date}.', 'Gerade braucht nichts Wasser. Nächstes Gießen: {date}.', 'Ora niente ha bisogno d’acqua. Prossima annaffiatura: {date}.'],
		'water.seeds': ['Only seeds so far. Learn your first cards and watch them sprout.', 'Bisher nur Samen. Lerne deine ersten Karten und sieh zu, wie sie keimen.', 'Per ora solo semi. Studia le prime carte e guardale germogliare.'],
		'plant': ['Learn new cards', 'Neue Karten lernen', 'Studia carte nuove'],
		'legend': ['How to read the garden', 'So liest du den Garten', 'Come si legge il giardino'],
		'legend.grow': ['Size is memory strength: how many days pass until your chance drops to 90 %.', 'Die Größe zeigt die Gedächtnisstärke: wie viele Tage vergehen, bis deine Chance auf 90 % sinkt.', 'La grandezza è la forza del ricordo: quanti giorni passano prima che la probabilità scenda al 90%.'],
		'legend.wilt': ['Freshness is your chance of knowing the card on the chosen day.', 'Die Frische zeigt deine Chance, die Karte am gewählten Tag zu wissen.', 'La freschezza è la probabilità di sapere la carta nel giorno scelto.'],
		'legend.0': ['new card', 'neue Karte', 'carta nuova'],
		'legend.1': ['under 4 days', 'unter 4 Tagen', 'meno di 4 giorni'],
		'legend.2': ['from 4 days', 'ab 4 Tagen', 'da 4 giorni'],
		'legend.3': ['from 3 weeks', 'ab 3 Wochen', 'da 3 settimane'],
		'legend.4': ['from 3 months', 'ab 3 Monaten', 'da 3 mesi'],
		'legend.stake': ['Stake: forgotten before, one tie each time (up to three)', 'Stab: schon vergessen, ein Band pro Mal (höchstens drei)', 'Tutore: già dimenticata, un laccio per volta (al massimo tre)'],
		'legend.drop': ['Drop: due now', 'Tropfen: jetzt fällig', 'Goccia: da ripassare ora'],
		'method': ['An estimate, not a measurement: it follows the FSRS-6 forgetting curve of your own reviews. “Every day” assumes each due card is reviewed on time and answered “Good”, plus {n} new cards a day (your setting). Only you see your garden, also in a shared deck.', 'Eine Schätzung, keine Messung: Sie folgt der FSRS-6-Vergessenskurve deiner eigenen Wiederholungen. „Täglich“ nimmt an, dass jede fällige Karte pünktlich wiederholt und mit „Gut“ beantwortet wird, dazu {n} neue Karten pro Tag (deine Einstellung). Deinen Garten siehst nur du, auch bei einem geteilten Deck.', 'È una stima, non una misura: segue la curva dell’oblio FSRS-6 dei tuoi ripassi. “Ogni giorno” suppone che ogni carta in scadenza sia ripassata in tempo con “Bene”, più {n} carte nuove al giorno (la tua impostazione). Il tuo giardino lo vedi solo tu, anche in un mazzo condiviso.'],
		'cut': ['The garden shows the first {n} of {total} cards in this deck; the numbers refer to these.', 'Der Garten zeigt die ersten {n} von {total} Karten dieses Decks; die Zahlen gelten für diese.', 'Il giardino mostra le prime {n} di {total} carte del mazzo; i numeri si riferiscono a queste.'],
		'paused': ['{n} paused cards are not planted.', '{n} pausierte Karten sind nicht gepflanzt.', '{n} carte in pausa non sono piantate.'],
		'paused.one': ['1 paused card is not planted.', '1 pausierte Karte ist nicht gepflanzt.', '1 carta in pausa non è piantata.'],
		'more': ['Related', 'Passend dazu', 'Vedi anche'],
		'go.exam': ['Plan for an exam date', 'Auf einen Prüfungstag planen', 'Prepara la data di un esame'],
		'go.doctor': ['Find cards that keep failing', 'Karten finden, die immer scheitern', 'Trova le carte che non entrano mai'],
		'list.cap': ['Plants of {title}, the most forgotten first', 'Pflanzen von {title}, die am stärksten vergessenen zuerst', 'Piante di {title}, le più dimenticate per prime'],
		'list.card': ['Card', 'Karte', 'Carta'],
		'list.stage': ['Plant', 'Pflanze', 'Pianta'],
		'list.chance': ['Chance', 'Chance', 'Probabilità'],
		'list.due': ['Next review', 'Nächste Wiederholung', 'Prossimo ripasso'],
		'list.lapses': ['Forgotten', 'Vergessen', 'Dimenticata'],
		'list.do': ['Action', 'Aktion', 'Azione'],
		'list.review': ['Review', 'Wiederholen', 'Ripassa'],
		'list.learn': ['Learn', 'Lernen', 'Studia'],
		'list.more': ['Show {n} more', '{n} weitere zeigen', 'Mostra altre {n}']
	};
	function lang() { return RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'de'; }
	function li() { var l = lang(); return l === 'en' ? 0 : l === 'it' ? 2 : 1; }
	function gt(k, v) {
		if (v && v.n === 1 && TT[k + '.one']) { k += '.one'; }
		var r = TT[k];
		var s = r ? r[li()] : k;
		if (v) { Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(x === 'n' || x === 'total' ? num(v[x]) : String(v[x])); }); }
		return s;
	}
	function num(n) { return RC.fmt.number(n); }
	function pct(r) {
		var v = Math.round((r || 0) * 100) / 100;
		try { return new Intl.NumberFormat(lang(), { style: 'percent' }).format(v); } catch (e) { return Math.round(v * 100) + '%'; }
	}
	function dateIn(days, long) {
		var d = new Date();
		d.setDate(d.getDate() + days);
		return RC.fmt.date(d, long ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'short' });
	}
	function dateOf(ts) {
		var d = new Date(ts * 1000);
		var style = { day: 'numeric', month: 'short' };
		if (d.getFullYear() !== new Date().getFullYear()) { style.year = 'numeric'; }
		return RC.fmt.date(d, style);
	}
	function dayLabel(d) { return gt(d < 2 ? 'day.' + d : 'day.n', { n: d, date: dateIn(d) }); }
	function strength(s) { return s < 1 ? gt('days.less') : gt('days', { n: Math.round(s) }); }
	function prefs() { try { return JSON.parse(RC.storage.get(KEY, '{}')) || {}; } catch (e) { return {}; } }
	function savePrefs(p) { RC.storage.set(KEY, JSON.stringify(p)); }
	function isNight() { return document.documentElement.getAttribute('data-theme') === 'dark'; }
	function dpr() { return Math.min(3, window.devicePixelRatio || 1); }

	/** Small static drawing of one plant, used by the detail card and the legend. */
	function portrait(canvas, plant, st, size, scale) {
		var k = dpr();
		canvas.width = size * k; canvas.height = size * k;
		canvas.style.width = canvas.style.height = size + 'px';
		var ctx = canvas.getContext('2d');
		ctx.setTransform(k, 0, 0, k, 0, 0);
		var u = size * (scale || 0.74);
		var opt = { lod: 2, night: isNight() };
		var tall = A.drawPlant(ctx, size / 2, size * 0.88, u, plant.traits, st, plant.lapses || 0, opt);
		if (tall > size * 0.8) { /* measured on the first drawing: big trees and tall flowers are scaled to fit */
			ctx.clearRect(0, 0, size, size);
			A.drawPlant(ctx, size / 2, size * 0.88, u * size * 0.8 / tall, plant.traits, st, plant.lapses || 0, opt);
		}
	}

	/* ---------------------------------------------------------------- view */

	function view(main, route, params, ctx) {
		var alive = function () { return !ctx || !ctx.alive || ctx.alive(); };
		var p = prefs();
		var qDeck = Number(route && route.query && route.query.deck) || 0;
		var S = { data: null, day: 0, mode: 'stop', view: p.view === 'list' ? 'list' : 'garden', sel: -1, shown: PAGE, zoom: 1, tx: 0, ty: 0, playing: false, grow: 1 };

		main.removeAttribute('aria-busy');
		main.innerHTML =
			'<section class="rc-gd">' +
			'<header class="rc-gd-head"><div><h1 class="rc-h1">' + RC.icon('leaf', 26) + '<span>' + esc(gt('title')) + '</span></h1><p class="rc-sub">' + esc(gt('sub')) + '</p></div>' +
			'<div class="rc-gd-tools">' +
			'<label class="rc-gd-pick"><span>' + esc(gt('deck')) + '</span><select data-deck></select></label>' +
			'<div class="rc-gd-seg" role="group" aria-label="' + esc(gt('view')) + '">' +
			'<button type="button" data-view="garden">' + esc(gt('view.garden')) + '</button>' +
			'<button type="button" data-view="list">' + esc(gt('view.list')) + '</button></div>' +
			'</div></header>' +
			'<div data-body><p class="rc-sub rc-gd-wait" role="status">' + esc(gt('loading')) + '</p></div>' +
			'</section>';
		var sel = main.querySelector('[data-deck]');
		var body = main.querySelector('[data-body]');
		var el = {};
		var lay = null;
		var W = 0;
		var H = 0;
		var frame = 0;
		var cleanups = [];

		function q(name) { return body.querySelector('[data-' + name + ']'); }
		function deckId() { return Number(sel.value || 0); }
		function plants() { return S.data ? S.data.plants : []; }
		function st(plant, day) { return A.stateAt(plant, day === undefined ? S.day : day, S.mode, S.data.curve); }

		function empty(titleKey, textKey, ctaKey, href) {
			body.innerHTML = '<div class="rc-gd-empty"><canvas data-empty aria-hidden="true"></canvas>' +
				'<h2>' + esc(gt(titleKey)) + '</h2><p>' + esc(gt(textKey)) + '</p>' +
				(href ? '<a class="rc-btn rc-btn--primary" href="' + href + '">' + esc(gt(ctaKey)) + '</a>' : '<button type="button" class="rc-btn rc-btn--primary" data-retry>' + esc(gt(ctaKey)) + '</button>') + '</div>';
			portrait(q('empty'), { traits: A.traits(7), lapses: 0 }, { seed: true, r: 0, stage: 0, stability: 0 }, 120, 1.6);
			var r = q('retry');
			if (r) { r.addEventListener('click', load); }
		}

		function load() {
			if (!alive()) { return; }
			stopTime();
			S.data = null;
			var id = deckId();
			main.querySelector('.rc-gd-tools').hidden = !id;
			if (!id) { empty('nodecks.t', 'nodecks.x', 'nodecks.c', '#/'); return; }
			savePrefs({ deckId: id, view: S.view });
			body.innerHTML = '<p class="rc-sub rc-gd-wait" role="status">' + esc(gt('loading')) + '</p>';
			RC.api.get('/api/garden?deck=' + id, { silent: true }).then(function (d) {
				if (!alive() || deckId() !== id) { return; }
				if (!d || d.status !== 'ok') { empty('nodata.t', 'nodata.x', 'nodata.c', '#/deck/' + id); return; }
				if (!d.plants.length) { empty('paused.t', 'paused.x', 'nodata.c', '#/deck/' + id); return; }
				d.plants.forEach(function (x) { x.traits = A.traits(x.id); });
				S.data = d; S.day = 0; S.mode = d.seeds === d.plants.length ? 'tend' : 'stop'; /* seeds can only grow */ S.sel = -1; S.shown = PAGE; S.zoom = 1; S.tx = 0; S.ty = 0;
				build();
			}).catch(function () { if (alive() && deckId() === id) { empty('failed.t', 'failed.x', 'retry'); } });
		}

		/* ------------------------------------------------------- skeleton */

		function build() {
			var d = S.data;
			var id = d.deckId;
			var allSeeds = d.seeds === d.plants.length;
			var water = d.due > 0 ? gt('water.n', { n: d.due }) : allSeeds ? gt('water.seeds') : gt('water.ok', { date: d.nextDue ? dateOf(d.nextDue) : gt('due.none') });
			var notes = [];
			if (d.totalCards > d.plants.length + d.paused) { notes.push(gt('cut', { n: d.plants.length + d.paused, total: d.totalCards })); }
			if (d.paused) { notes.push(gt('paused', { n: d.paused })); }
			body.innerHTML =
				'<div class="rc-gd-card">' +
				'<div class="rc-gd-top">' +
				'<p class="rc-gd-count"><strong data-big></strong><span><b>' + esc(gt('of', { n: d.plants.length })) + '</b><span data-when></span></span></p>' +
				'<div class="rc-gd-modes" role="group" aria-label="' + esc(gt('mode')) + '">' +
				['stop', 'tend'].map(function (m) {
					return '<button type="button" class="rc-gd-mode rc-gd-mode--' + m + '" data-mode="' + m + '"><span>' + esc(gt('mode.' + m)) + '</span><b data-n-' + m + '></b></button>';
				}).join('') + '</div></div>' +
				'<div class="rc-gd-stage" data-stage>' +
				'<canvas data-canvas tabindex="0" role="img"></canvas>' +
				'<div class="rc-gd-zoom"><button type="button" data-zoom="1" aria-label="' + esc(gt('zoom.in')) + '" title="' + esc(gt('zoom.in')) + '">' + RC.icon('plus', 18) + '</button>' +
				'<button type="button" data-zoom="-1" aria-label="' + esc(gt('zoom.out')) + '" title="' + esc(gt('zoom.out')) + '"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg></button></div>' +
				'</div>' +
				'<div class="rc-gd-time">' +
				'<button type="button" class="rc-gd-play" data-play></button>' +
				'<div class="rc-gd-slide"><div class="rc-gd-slide__top"><output data-day></output><span data-work></span></div>' +
				'<input type="range" min="0" max="' + d.days + '" step="1" value="0" data-range aria-label="' + esc(gt('slider')) + '">' +
				'<div class="rc-gd-ticks" aria-hidden="true"><span>' + esc(gt('day.0')) + '</span><span>' + esc(dateIn(30)) + '</span><span>' + esc(dateIn(60)) + '</span><span>' + esc(dateIn(90)) + '</span></div></div>' +
				'</div></div>' +
				'<div class="rc-gd-list" data-list hidden></div>' +
				'<div class="rc-gd-under">' +
				'<section class="rc-gd-panel" data-panel aria-live="polite"></section>' +
				'<section class="rc-gd-panel rc-gd-water">' + drop() + '<div><p>' + esc(water) + '</p>' +
				(d.due > 0 ? '<a class="rc-btn rc-btn--primary" href="#/review/' + id + '?focus=wilted">' + esc(gt('water')) + '</a>' : '') +
				(d.due === 0 && d.seeds > 0 ? '<a class="rc-btn' + (allSeeds ? ' rc-btn--primary' : '') + '" href="#/review/' + id + '">' + esc(gt('plant')) + '</a>' : '') +
				'</div></section></div>' +
				'<details class="rc-gd-legend"><summary>' + esc(gt('legend')) + '</summary><div data-legend></div></details>' +
				(notes.length ? '<p class="rc-sub">' + esc(notes.join(' ')) + '</p>' : '') +
				'<p class="rc-sub rc-gd-method">' + esc(gt('method', { n: d.newPerDay })) + '</p>' +
				'<nav class="rc-gd-links" aria-label="' + esc(gt('more')) + '"><a href="#/exam">' + RC.icon('clock', 16) + esc(gt('go.exam')) + '</a><a href="#/doctor?deck=' + id + '">' + RC.icon('info', 16) + esc(gt('go.doctor')) + '</a></nav>';

			['big', 'when', 'n-stop', 'n-tend', 'stage', 'canvas', 'play', 'day', 'work', 'range', 'list', 'panel', 'legend'].forEach(function (n) { el[n] = q(n); });
			body.querySelectorAll('[data-mode]').forEach(function (b) {
				b.addEventListener('click', function () { S.mode = b.getAttribute('data-mode'); paint(); });
			});
			el.range.addEventListener('input', function () { stopTime(); S.day = Number(el.range.value); paint(); });
			el.play.addEventListener('click', function () { if (S.playing) { stopTime(); paint(); } else { runTime(); } });
			body.querySelectorAll('[data-zoom]').forEach(function (b) {
				b.addEventListener('click', function () { zoomAt(W / 2, H * 0.6, b.getAttribute('data-zoom') === '1' ? 1.6 : 1 / 1.6); });
			});
			body.querySelector('.rc-gd-legend').addEventListener('toggle', function () { if (this.open) { legend(); } });
			wireCanvas();
			applyView();
			if (S.view === 'garden') { growIn(); }
		}
		function drop() {
			return '<svg class="rc-gd-dropicon" viewBox="0 0 32 40" width="32" height="40" aria-hidden="true"><path d="M16 2c5 9 12 14 12 22a12 12 0 0 1-24 0C4 16 11 11 16 2Z" fill="currentColor"/><path d="M10 24a6 6 0 0 0 5 6" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round"/></svg>';
		}

		function applyView() {
			main.querySelectorAll('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-view') === S.view ? 'true' : 'false'); });
			if (!S.data) { return; }
			el.stage.hidden = S.view !== 'garden';
			el.list.hidden = S.view !== 'list';
			el.panel.hidden = S.view !== 'garden';
			if (S.view === 'garden') { measure(); }
			paint();
		}

		/* ---------------------------------------------------------- paint */

		function whole() { return Math.round(S.day); }
		function paint() {
			if (!S.data || !alive()) { return; }
			var d = whole();
			var o = S.data.outlook;
			el.big.textContent = num(Math.round(o[S.mode][d]));
			el.when.textContent = d === 0 ? gt('expect.now') : gt('expect.then', { date: dateIn(d, true) });
			el['n-stop'].textContent = gt('mode.n', { n: Math.round(o.stop[d]) });
			el['n-tend'].textContent = gt('mode.n', { n: Math.round(o.tend[d]) });
			body.querySelectorAll('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-mode') === S.mode ? 'true' : 'false'); });
			el.day.textContent = dayLabel(d);
			var work = 0;
			for (var i = 1; i <= d; i++) { work += o.reviews[i]; }
			el.work.textContent = d === 0 ? '' : S.mode === 'stop' ? gt('stopnote') : gt('work', { n: work });
			el.range.value = String(d);
			el.range.style.setProperty('--rc-gd-fill', (d / S.data.days * 100) + '%');
			el.range.setAttribute('aria-valuetext', dayLabel(d) + '. ' + el.big.textContent + ' ' + gt('of', { n: S.data.plants.length }) + ' ' + el.when.textContent);
			el.play.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor"><path d="' + (S.playing ? 'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z' : 'M8 4.8v14.4c0 .8.9 1.3 1.6.8l10.6-7.2c.6-.4.6-1.2 0-1.6L9.6 4c-.7-.5-1.6 0-1.6.8Z') + '"/></svg>';
			el.play.setAttribute('aria-label', gt(S.playing ? 'pause' : 'play'));
			el.play.title = gt(S.playing ? 'pause' : 'play');
			if (S.view === 'garden') {
				label();
				draw();
				if (!S.playing) { panel(); }
			} else if (!S.playing || Date.now() - (S.listAt || 0) > 400) {
				S.listAt = Date.now();
				list();
			}
		}
		function label() {
			var n = [0, 0, 0, 0, 0];
			plants().forEach(function (x) { n[st(x).stage]++; });
			var parts = [];
			n.forEach(function (c, i) { if (c) { parts.push(num(c) + ' ' + gt((c === 1 ? 'stage.' : 'stages.') + i)); } });
			el.canvas.setAttribute('aria-label', gt('canvas', { title: S.data.title, list: parts.join(', ') }));
		}
		function measure() {
			var w = el.stage.clientWidth;
			if (!w) { return; }
			W = w;
			H = Math.round(w < 560 ? Math.max(340, w * 1.05) : Math.min(500, Math.max(380, w * 0.46)));
			var k = dpr();
			el.canvas.style.height = H + 'px';
			el.canvas.width = Math.round(W * k);
			el.canvas.height = Math.round(H * k);
			lay = A.layout(plants(), W, H);
			clampView();
		}
		function draw() {
			if (frame) { return; }
			frame = window.requestAnimationFrame(function () { frame = 0; render(); });
		}
		function lodOf(px) { return px < 15 ? 0 : px < 38 ? 1 : 2; }
		function render() {
			if (!alive() || !lay || !S.data || S.view !== 'garden') { return; }
			var c = el.canvas.getContext('2d');
			var k = dpr();
			var night = isNight();
			c.setTransform(k * S.zoom, 0, 0, k * S.zoom, k * S.tx, k * S.ty);
			A.drawScene(c, W, H, lay, { night: night, hour: new Date().getHours() });
			var list = plants();
			var chosen = lay.spots[S.sel];
			if (chosen) {
				c.fillStyle = night ? 'rgba(255,236,160,.30)' : 'rgba(255,255,255,.62)';
				c.strokeStyle = night ? '#ffe9a8' : '#ffffff';
				c.lineWidth = 2.5 / S.zoom;
				c.beginPath();
				c.ellipse(chosen.x, chosen.y, Math.max(7 / S.zoom, chosen.u * 0.3), Math.max(3 / S.zoom, chosen.u * 0.1), 0, 0, Math.PI * 2);
				c.fill(); c.stroke();
			}
			var now = S.data.now;
			/* plants are drawn in screen units, so that lines stay fine at every zoom */
			c.setTransform(k, 0, 0, k, 0, 0);
			for (var i = 0; i < list.length; i++) {
				var s = lay.spots[i];
				var sx = s.x * S.zoom + S.tx;
				var sy = s.y * S.zoom + S.ty;
				var su = s.u * S.zoom;
				s.h = s.h || su;
				if (sx < -su || sx > W + su || sy < -su * 0.3 || sy > H + su * 1.6) { continue; }
				var state = st(list[i]);
				var grow = S.grow >= 1 ? 1 : Math.min(1, Math.max(0.02, S.grow * 1.6 - (s.x / W) * 0.6));
				s.h = A.drawPlant(c, sx, sy, su, list[i].traits, state, list[i].lapses, { lod: lodOf(su), night: night, grow: grow * (2 - grow) }) / S.zoom;
				if (S.day === 0 && su > 52 && grow === 1 && !state.seed && list[i].dueAt <= now) {
					A.drawDrop(c, sx - list[i].traits.dir * su * 0.2, sy - s.h * S.zoom - su * 0.06, Math.min(11, su * 0.085), night);
				}
			}
			if (chosen) {
				var tx = chosen.x * S.zoom + S.tx;
				var ty = (chosen.y - chosen.h) * S.zoom + S.ty - Math.max(10, chosen.u * S.zoom * 0.12);
				var m = 7;
				c.beginPath();
				c.moveTo(tx - m, ty - m); c.lineTo(tx + m, ty - m); c.lineTo(tx, ty + m * 0.5); c.closePath();
				c.fillStyle = night ? '#ffe9a8' : '#0f766e';
				c.strokeStyle = night ? '#1b2445' : '#ffffff';
				c.lineJoin = 'round';
				c.lineWidth = 2.5;
				c.stroke(); c.fill();
			}
		}

		/* ----------------------------------------------------------- time */

		function stopTime() { S.playing = false; S.day = Math.round(S.day); }
		function runTime() {
			if (RC.reducedMotion()) { S.day = S.day >= S.data.days ? 0 : S.data.days; paint(); return; }
			if (S.day >= S.data.days) { S.day = 0; }
			S.playing = true;
			S.grow = 1;
			var data = S.data;
			var prev = 0;
			(function tick(ts) {
				if (!S.playing || !alive() || S.data !== data) { return; }
				if (ts && prev) { S.day = Math.min(data.days, S.day + Math.min(100, ts - prev) * data.days / 9000); }
				prev = ts || 0;
				if (S.day >= data.days) { stopTime(); paint(); return; }
				paint();
				window.requestAnimationFrame(tick);
			})();
		}
		function growIn() {
			if (RC.reducedMotion() || plants().length > 600) { return; }
			var data = S.data;
			var t0 = 0;
			S.grow = 0;
			window.requestAnimationFrame(function tick(ts) {
				if (!alive() || S.data !== data || S.grow >= 1) { S.grow = 1; return; }
				t0 = t0 || ts;
				S.grow = Math.min(1, (ts - t0) / 900);
				render();
				if (S.grow < 1) { window.requestAnimationFrame(tick); }
			});
		}

		/* ------------------------------------------------ zoom and choose */

		function clampView() {
			S.tx = Math.min(0, Math.max(W * (1 - S.zoom), S.tx));
			S.ty = Math.min(0, Math.max(H * (1 - S.zoom), S.ty));
			el.canvas.classList.toggle('is-zoomed', S.zoom > 1);
			body.querySelector('[data-zoom="-1"]').disabled = S.zoom <= 1;
			body.querySelector('[data-zoom="1"]').disabled = S.zoom >= 10;
		}
		function zoomAt(x, y, factor) {
			var z = Math.min(10, Math.max(1, S.zoom * factor));
			S.tx = x - (x - S.tx) * z / S.zoom;
			S.ty = y - (y - S.ty) * z / S.zoom;
			S.zoom = z;
			clampView();
			draw();
		}
		/** The plant under a point; front rows win, otherwise the nearest one within a finger's width. */
		function hit(px, py) {
			var x = (px - S.tx) / S.zoom;
			var y = (py - S.ty) / S.zoom;
			var best = -1;
			var bestD = 26 / S.zoom;
			for (var i = lay.spots.length - 1; i >= 0; i--) {
				var s = lay.spots[i];
				var h = Math.max(s.h || 0, s.u * 0.2);
				var dx = Math.abs(x - s.x);
				if (dx < s.u * 0.24 && y < s.y + s.u * 0.08 && y > s.y - h) { return i; }
				var dist = Math.hypot(dx, y < s.y - h ? s.y - h - y : Math.max(0, y - s.y));
				if (dist < bestD) { bestD = dist; best = i; }
			}
			return best;
		}
		function select(i, reveal) {
			S.sel = i;
			var s = lay && lay.spots[i];
			if (s && S.zoom > 1) {
				var sx = s.x * S.zoom + S.tx;
				var sy = s.y * S.zoom + S.ty;
				if (sx < 30 || sx > W - 30) { S.tx = W / 2 - s.x * S.zoom; }
				if (sy < 60 || sy > H - 20) { S.ty = H * 0.6 - s.y * S.zoom; }
				clampView();
			}
			draw();
			panel();
			if (reveal && i >= 0) {
				var box = el.panel.getBoundingClientRect();
				if (box.bottom > window.innerHeight) { el.panel.scrollIntoView({ block: 'center', behavior: RC.reducedMotion() ? 'auto' : 'smooth' }); }
			}
		}
		function wireCanvas() {
			var cv = el.canvas;
			var pts = {};
			var moved = 0;
			var pinch = 0;
			function at(e) { var b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
			function ids() { return Object.keys(pts); }
			cv.addEventListener('pointerdown', function (e) {
				if (!ids().length) { moved = 0; }
				pts[e.pointerId] = at(e);
				if (S.zoom > 1 || ids().length > 1) { try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } }
				pinch = 0;
			});
			cv.addEventListener('pointermove', function (e) {
				var last = pts[e.pointerId];
				if (!last) { return; }
				var p2 = at(e);
				moved += Math.hypot(p2.x - last.x, p2.y - last.y);
				pts[e.pointerId] = p2;
				var k = ids();
				if (k.length === 2) {
					moved = 99; /* a pinch never chooses a plant */
					var a = pts[k[0]];
					var b = pts[k[1]];
					var dist = Math.hypot(a.x - b.x, a.y - b.y);
					if (pinch) { zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, dist / pinch); }
					pinch = dist;
				} else if (S.zoom > 1 && moved > 6) {
					S.tx += p2.x - last.x; S.ty += p2.y - last.y;
					clampView(); draw();
				}
			});
			function up(e) {
				delete pts[e.pointerId];
				pinch = 0;
			}
			/* on click, not on pointerup: choosing may scroll the page, and the click must not land on what moves under the finger */
			cv.addEventListener('click', function (e) {
				if (moved >= 9) { return; }
				var p2 = at(e);
				var i = hit(p2.x, p2.y);
				stopTime();
				paint();
				select(i, true);
			});
			cv.addEventListener('pointerup', up);
			cv.addEventListener('pointercancel', up);
			cv.addEventListener('pointerleave', up);
			cv.addEventListener('wheel', function (e) {
				if (!e.ctrlKey && !e.metaKey) { return; } /* plain scrolling belongs to the page */
				e.preventDefault();
				var p2 = at(e);
				zoomAt(p2.x, p2.y, Math.exp(-e.deltaY * 0.008));
			}, { passive: false });
			cv.addEventListener('keydown', function (e) {
				var n = plants().length;
				var row = lay.rows.length > 1 ? lay.rows[lay.rows.length - 1].count : 1;
				var step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: row, ArrowUp: -row }[e.key];
				if (step) {
					e.preventDefault();
					select(S.sel < 0 ? 0 : Math.min(n - 1, Math.max(0, S.sel + step)));
				} else if (e.key === 'Home' || e.key === 'End') {
					e.preventDefault();
					select(e.key === 'Home' ? 0 : n - 1);
				} else if (e.key === 'Enter' && S.sel >= 0) {
					e.preventDefault();
					window.location.hash = reviewHref(plants()[S.sel]);
				} else if (e.key === '+' || e.key === '-') {
					e.preventDefault();
					var s = lay.spots[S.sel];
					zoomAt(s ? s.x * S.zoom + S.tx : W / 2, s ? s.y * S.zoom + S.ty : H * 0.6, e.key === '+' ? 1.6 : 1 / 1.6);
				} else if (e.key === 'Escape') { select(-1); }
			});
		}

		/* --------------------------------------------------------- detail */

		function reviewHref(plant) { return '#/review/' + S.data.deckId + '?card=' + plant.id; }
		function dueText(plant) { return plant.seed ? gt('due.none') : plant.dueAt <= S.data.now ? gt('due.now') : dateOf(plant.dueAt); }
		function what(state) { return gt('stage.' + state.stage) + (state.seed ? '' : ', ' + gt('mood.' + A.mood(state.r))); }

		function panel() {
			var plant = plants()[S.sel];
			var key = plant ? [plant.id, S.day, S.mode, isNight()].join('|') : '-';
			if (el.panel.getAttribute('data-key') === key) { return; }
			var keep = el.panel.contains(document.activeElement) ? document.activeElement.getAttribute('data-step') : null;
			el.panel.setAttribute('data-key', key);
			if (!plant) {
				el.panel.innerHTML = '<div class="rc-gd-hint"><h2>' + esc(gt('tap.t')) + '</h2><p>' + esc(gt('tap.x')) + '</p></div>';
				return;
			}
			var today = A.stateAt(plant, 0, 'stop', S.data.curve);
			var then = st(plant);
			var facts = [];
			if (!plant.seed) { facts.push([gt('p.today'), pct(today.r)]); }
			if (S.day > 0 && !then.seed) { facts.push([gt('p.then'), pct(then.r)]); }
			if (!plant.seed) { facts.push([gt('p.due'), dueText(plant)], [gt('p.strength'), strength(plant.stability)]); }
			el.panel.innerHTML =
				'<canvas class="rc-gd-pic" data-pic aria-hidden="true"></canvas>' +
				'<div class="rc-gd-info"><p class="rc-gd-kind">' + esc(what(then)) + '</p>' +
				'<h2 class="rc-gd-front">' + esc(plant.front) + '</h2>' +
				(facts.length ? '<dl class="rc-gd-facts">' + facts.map(function (f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl>' : '') +
				(plant.seed ? '<p class="rc-gd-note">' + esc(gt('p.seed')) + '</p>' : '') +
				(plant.lapses > 0 ? '<p class="rc-gd-note">' + esc(gt('p.lapses', { n: plant.lapses })) + '</p>' : '') +
				'<div class="rc-gd-do"><a class="rc-btn rc-btn--primary" href="' + reviewHref(plant) + '">' + esc(gt(plant.seed ? 'p.learn' : 'p.review')) + '</a>' +
				'<button type="button" class="rc-gd-step" data-step="-1" aria-label="' + esc(gt('p.prev')) + '"' + (S.sel === 0 ? ' disabled' : '') + '>' + RC.icon('back', 18) + '</button>' +
				'<button type="button" class="rc-gd-step" data-step="1" aria-label="' + esc(gt('p.next')) + '"' + (S.sel === plants().length - 1 ? ' disabled' : '') + '>' + RC.icon('arrow', 18) + '</button></div></div>';
			portrait(el.panel.querySelector('[data-pic]'), plant, then, 128);
			el.panel.querySelectorAll('[data-step]').forEach(function (b) {
				b.addEventListener('click', function () { select(S.sel + Number(b.getAttribute('data-step'))); });
				if (keep && b.getAttribute('data-step') === keep) { b.focus({ preventScroll: true }); }
			});
		}

		/* ----------------------------------------------------------- list */

		function list() {
			var rows = plants().map(function (x) { return { p: x, s: st(x) }; });
			rows.sort(function (a, b) { return (a.s.seed - b.s.seed) || (a.s.r - b.s.r) || (a.p.id - b.p.id); });
			var rest = rows.length - S.shown;
			el.list.innerHTML = '<table><caption>' + esc(gt('list.cap', { title: S.data.title })) + '</caption><thead><tr>' +
				['card', 'stage', 'chance', 'due', 'lapses', 'do'].map(function (k) { return '<th scope="col">' + esc(gt('list.' + k)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
				rows.slice(0, S.shown).map(function (r) {
					var cell = function (k, v) { return '<td data-l="' + esc(gt('list.' + k)) + '">' + v + '</td>'; };
					return '<tr><th scope="row">' + esc(r.p.front) + '</th>' +
						cell('stage', esc(what(r.s))) +
						cell('chance', r.s.seed ? '–' : '<span class="rc-gd-bar" aria-hidden="true"><i style="width:' + Math.round(r.s.r * 100) + '%"></i></span>' + esc(pct(r.s.r))) +
						cell('due', esc(dueText(r.p))) + cell('lapses', r.p.lapses ? num(r.p.lapses) + '×' : '–') +
						'<td class="rc-gd-act"><a class="rc-btn" href="' + reviewHref(r.p) + '" aria-label="' + esc(gt(r.p.seed ? 'list.learn' : 'list.review') + ': ' + r.p.front) + '">' + esc(gt(r.p.seed ? 'list.learn' : 'list.review')) + '</a></td></tr>';
				}).join('') + '</tbody></table>' +
				(rest > 0 ? '<button type="button" class="rc-btn" data-more>' + esc(gt('list.more', { n: Math.min(PAGE, rest) })) + '</button>' : '');
			var more = el.list.querySelector('[data-more]');
			if (more) {
				more.addEventListener('click', function () {
					var first = S.shown;
					S.shown += PAGE;
					list();
					var link = el.list.querySelectorAll('.rc-gd-act a')[first];
					if (link) { link.focus({ preventScroll: true }); }
				});
			}
		}

		/* --------------------------------------------------------- legend */

		function legend() {
			var item = function (n, title, text) { return '<li><canvas data-lg="' + n + '" aria-hidden="true"></canvas>' + (title ? '<b>' + esc(title) + '</b>' : '') + '<span>' + esc(text) + '</span></li>'; };
			el.legend.innerHTML =
				'<p>' + esc(gt('legend.grow')) + '</p><ul>' + [0, 1, 2, 3, 4].map(function (i) { return item(i, gt('stage.' + i), gt('legend.' + i)); }).join('') + '</ul>' +
				'<p>' + esc(gt('legend.wilt')) + '</p><ul>' + [0.97, 0.82, 0.65, 0.42].map(function (r, i) { return item(5 + i, pct(r), gt('mood.' + A.mood(r))); }).join('') +
				item(9, '', gt('legend.stake')) + '</ul><p class="rc-gd-legdrop">' + drop() + esc(gt('legend.drop')) + '</p>';
			var tr = A.traits(4);
			[[0, 0], [2, 0.98], [12, 0.98], [50, 0.98], [300, 0.98], [14, 0.97], [14, 0.82], [14, 0.65], [14, 0.42], [14, 0.98]].forEach(function (x, i) {
				portrait(el.legend.querySelector('[data-lg="' + i + '"]'), { traits: tr, lapses: i === 9 ? 2 : 0 }, { seed: !x[0], stability: x[0], r: x[1], stage: A.stageOf(x[0]) }, 84, i === 4 ? 0.68 : i > 4 ? 0.95 : 0.85);
			});
		}

		/* ----------------------------------------------------------- wire */

		main.querySelectorAll('[data-view]').forEach(function (b) {
			b.addEventListener('click', function () {
				S.view = b.getAttribute('data-view');
				savePrefs({ deckId: deckId(), view: S.view });
				applyView();
			});
		});
		var onResize = RC.debounce(function () {
			if (!alive()) { dispose(); return; }
			if (S.data && S.view === 'garden' && el.stage.clientWidth !== W) { measure(); draw(); }
		}, 120);
		var themeWatch = new MutationObserver(function () {
			if (!alive()) { dispose(); return; }
			if (S.data) { paint(); if (body.querySelector('.rc-gd-legend').open) { legend(); } }
		});
		function dispose() { cleanups.forEach(function (fn) { fn(); }); cleanups = []; }
		window.addEventListener('resize', onResize);
		window.addEventListener('hashchange', dispose);
		themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
		cleanups.push(function () { window.removeEventListener('resize', onResize); window.removeEventListener('hashchange', dispose); themeWatch.disconnect(); });
		sel.addEventListener('change', load);
		applyView();

		function fillDecks(decks) {
			if (!alive()) { return; }
			var rows = (Array.isArray(decks) ? decks : (decks && decks.decks) || []).filter(function (d) { return d && !(d.deletedAt || d.deleted_at); });
			sel.innerHTML = rows.map(function (d) { return '<option value="' + Number(d.id) + '">' + esc(d.title || '') + '</option>'; }).join('');
			var want = [qDeck, Number(p.deckId)].concat(rows.length ? [Number(rows[0].id)] : []).filter(function (id) { return rows.some(function (d) { return Number(d.id) === id; }); })[0];
			if (want) { sel.value = String(want); }
			load();
		}
		RC.api.get('/api/decks', { silent: true }).then(fillDecks).catch(function () {
			if (alive()) { empty('failed.t', 'failed.x', 'retry'); q('retry').addEventListener('click', function () { view(main, route, params, ctx); }); }
		});
	}

	RC.garden = { view: view, TT: TT };
})();
