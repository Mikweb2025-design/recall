/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — just-for-fun mini-games played with the cards of a deck:
 * Memory (match question and answer), Lightning (true or false against the
 * clock) and Boss Battle (multiple choice, three hearts).
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.fun || RC.games) {
		return;
	}
	var F = RC.fun;
	var esc = RC.esc;

	F.addStrings = F.addStrings || null;
	var GT = {
		'g.title': ['Play', 'Spielen', 'Gioca'],
		'g.sub': ['Learn without noticing. Pick a deck and a game.', 'Lernen ohne es zu merken. Wähle ein Deck und ein Spiel.', 'Impara senza accorgertene. Scegli un mazzo e un gioco.'],
		'g.deck': ['Deck', 'Deck', 'Mazzo'],
		'g.play': ['Play', 'Los geht’s', 'Gioca'],
		'g.again': ['Play again', 'Nochmal', 'Rigioca'],
		'g.more': ['More games', 'Mehr Spiele', 'Altri giochi'],
		'g.memory': ['Memory', 'Memory', 'Memory'],
		'g.memory.d': ['Flip tiles and match each question with its answer.', 'Decke Kacheln auf und finde Frage und Antwort.', 'Gira le tessere e abbina domande e risposte.'],
		'g.lightning': ['Lightning', 'Blitz', 'Lampo'],
		'g.lightning.d': ['True or false? 60 seconds, as many as you can.', 'Richtig oder falsch? 60 Sekunden, so viele du schaffst.', 'Vero o falso? 60 secondi, più che puoi.'],
		'g.boss': ['Boss Battle', 'Boss-Kampf', 'Boss Battle'],
		'g.boss.d': ['Answer right to hurt the boss. Three hearts only!', 'Richtig antworten verletzt den Boss. Nur drei Herzen!', 'Rispondi bene per colpire il boss. Solo tre cuori!'],
		'g.need': ['This deck needs at least {n} cards with answers.', 'Dieses Deck braucht mindestens {n} Karten mit Antworten.', 'Questo mazzo ha bisogno di almeno {n} carte con risposta.'],
		'g.nodeck': ['Create a deck with a few cards first.', 'Erstelle zuerst ein Deck mit ein paar Karten.', 'Crea prima un mazzo con qualche carta.'],
		'g.moves': ['Moves', 'Züge', 'Mosse'],
		'g.time': ['Time', 'Zeit', 'Tempo'],
		'g.score': ['Score', 'Punkte', 'Punti'],
		'g.true': ['True', 'Richtig', 'Vero'],
		'g.false': ['False', 'Falsch', 'Falso'],
		'g.win': ['You did it!', 'Geschafft!', 'Ce l’hai fatta!'],
		'g.lose': ['So close!', 'Knapp daneben!', 'Ci sei quasi!'],
		'g.timesup': ['Time’s up!', 'Zeit um!', 'Tempo scaduto!'],
		'g.best': ['Best: {n}', 'Rekord: {n}', 'Record: {n}'],
		'g.boss.hp': ['Boss', 'Boss', 'Boss'],
		'g.hit': ['Critical hit!', 'Volltreffer!', 'Colpo critico!'],
		'g.ouch': ['Ouch!', 'Autsch!', 'Ahia!'],
		'g.ready': ['Ready?', 'Bereit?', 'Pronti?'],
		'g.loading': ['Loading cards…', 'Karten werden geladen …', 'Carico le carte…'],
		'g.back': ['Back', 'Zurück', 'Indietro']
	};
	var TT_REF = null;
	function gt(key, vars) {
		var row = GT[key];
		var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'en';
		var s = row ? row[l === 'de' ? 1 : l === 'it' ? 2 : 0] : key;
		if (vars) { Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); }); }
		return s;
	}

	/* ---------------------------------------------------------- helpers */

	function plain(s, max) {
		s = String(s == null ? '' : s)
			.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')
			.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
			.replace(/[*_`#>~]+/g, '').replace(/\s+/g, ' ').trim();
		max = max || 90;
		return s.length > max ? s.slice(0, max - 1) + '…' : s;
	}
	function shuffle(a) {
		a = a.slice();
		for (var i = a.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0; var t = a[i]; a[i] = a[j]; a[j] = t; }
		return a;
	}
	function sample(a, n) { return shuffle(a).slice(0, n); }

	var timers = [];
	var offKeys = null;
	function later(fn, ms) { var id = window.setTimeout(fn, ms); timers.push(id); return id; }
	function every(fn, ms) { var id = window.setInterval(fn, ms); timers.push(id); return id; }
	function stopAll() {
		timers.forEach(function (id) { window.clearTimeout(id); window.clearInterval(id); });
		timers = [];
		if (offKeys) { offKeys(); offKeys = null; }
		F.hideCombo();
	}
	function onKeys(handler) {
		function h(e) {
			if (e.target && /input|textarea|select/i.test(e.target.tagName)) { return; }
			handler(e);
		}
		document.addEventListener('keydown', h);
		offKeys = function () { document.removeEventListener('keydown', h); };
	}
	window.addEventListener('hashchange', stopAll);

	function loadCards(deckId) {
		return RC.api.get('/api/decks/' + deckId + '/cards?perPage=200', { silent: true }).then(function (d) {
			var list = Array.isArray(d) ? d : (d && d.cards) || [];
			var seen = {};
			return list.map(function (c) { return { id: c.id, q: plain(c.front, 120), a: plain(c.back, 90) }; })
				.filter(function (c) { if (!c.q || !c.a || seen[c.a]) { return false; } seen[c.a] = true; return true; });
		});
	}
	function loadDecks() {
		var st = RC.app && RC.app.state;
		if (st && st.decks && st.decks.length) { return Promise.resolve(st.decks); }
		return RC.api.get('/api/decks', { silent: true }).then(function (d) {
			var list = Array.isArray(d) ? d : (d && d.decks) || [];
			if (st) { st.decks = list; }
			return list;
		});
	}

	function stars(n) { return '<div class="rc-stars" aria-label="' + n + '/3">' + [1, 2, 3].map(function (i) { return '<span class="' + (i <= n ? 'is-on' : '') + '" style="animation-delay:' + (i * 0.18) + 's">★</span>'; }).join('') + '</div>'; }

	function result(stage, opts) {
		var best = opts.best != null ? '<p class="rc-result__best">' + esc(gt('g.best', { n: opts.best })) + '</p>' : '';
		stage.innerHTML = '<div class="rc-result rc-result--' + (opts.win ? 'win' : 'lose') + '">' +
			F.mascot(opts.win ? 'cheer' : 'sad', 130) +
			'<h2 class="rc-result__title">' + esc(opts.title) + '</h2>' +
			(opts.stars != null ? stars(opts.stars) : '') +
			'<p class="rc-result__line">' + esc(opts.line || '') + '</p>' +
			'<p class="rc-result__xp">+' + opts.xp + ' XP</p>' + best +
			'<div class="rc-result__cta"><button type="button" class="rc-btn rc-btn--primary rc-btn--lg" data-again>' + esc(gt('g.again')) + '</button>' +
			'<a class="rc-btn rc-btn--lg" href="#/play">' + esc(gt('g.more')) + '</a></div></div>';
		if (opts.win) { F.sound('win'); F.confetti({ count: 160 }); } else { F.sound('lose'); }
		var again = stage.querySelector('[data-again]');
		if (again) { again.addEventListener('click', opts.again); again.focus(); }
	}

	/* ---------------------------------------------------------------- hub */

	var GAMES = [
		['memory', '🧩', 'g.memory', 'g.memory.d', 3],
		['lightning', '⚡', 'g.lightning', 'g.lightning.d', 4],
		['boss', '🐉', 'g.boss', 'g.boss.d', 4]
	];

	function viewHub(main) {
		stopAll();
		main.removeAttribute('aria-busy');
		main.innerHTML = '<div class="rc-skeleton-hero"></div>';
		return loadDecks().then(function (decks) {
			if (!main.isConnected) { return; }
			decks = decks || [];
			var last = Number(RC.storage.get('rc.play.deck', 0)) || 0;
			if (!decks.some(function (d) { return Number(d.id) === last; })) { last = decks[0] ? Number(decks[0].id) : 0; }
			var g = F.state.games;
			var bests = { memory: g.memory.stars ? '★'.repeat(g.memory.stars) : '', lightning: g.lightning.best ? gt('g.best', { n: g.lightning.best }) : '', boss: g.boss.wins ? '🏆 ' + g.boss.wins : '' };
			main.innerHTML = '<div class="rc-page-head"><div class="rc-page-head__row"><div class="rc-page-head__text"><p class="rc-eyebrow">🎮 Recall</p><h1 class="rc-h1">' + esc(gt('g.title')) + '</h1><p class="rc-sub">' + esc(gt('g.sub')) + '</p></div></div></div>' +
				(decks.length ? '<label class="rc-deckpick"><span>' + esc(gt('g.deck')) + '</span><select id="rc-play-deck" class="rc-input">' + decks.map(function (d) { return '<option value="' + Number(d.id) + '"' + (Number(d.id) === last ? ' selected' : '') + '>' + esc(d.title) + '</option>'; }).join('') + '</select></label>' : '<p class="rc-note">' + esc(gt('g.nodeck')) + '</p>') +
				'<div class="rc-gamegrid">' + GAMES.map(function (x, i) {
					return '<button type="button" class="rc-gamecard rc-gamecard--' + x[0] + '" data-game="' + x[0] + '"' + (decks.length ? '' : ' disabled') + ' style="animation-delay:' + (i * 0.08) + 's">' +
						'<span class="rc-gamecard__ico">' + x[1] + '</span><strong>' + esc(gt(x[2])) + '</strong><span class="rc-gamecard__d">' + esc(gt(x[3])) + '</span>' +
						'<span class="rc-gamecard__foot"><span class="rc-gamecard__best">' + esc(bests[x[0]]) + '</span><span class="rc-gamecard__go">' + esc(gt('g.play')) + ' →</span></span></button>';
				}).join('') + '</div>';
			Array.prototype.forEach.call(main.querySelectorAll('[data-game]'), function (btn) {
				btn.addEventListener('click', function () {
					var sel = main.querySelector('#rc-play-deck');
					var id = sel ? Number(sel.value) : 0;
					if (!id) { return; }
					RC.storage.set('rc.play.deck', id);
					F.sound('pop');
					window.location.hash = '#/play/' + btn.getAttribute('data-game') + '/' + id;
				});
			});
		});
	}

	/* ------------------------------------------------------------ shell */

	function viewGame(main, route, params) {
		stopAll();
		var game = params[1];
		var deckId = Number(params[2]);
		main.removeAttribute('aria-busy');
		main.innerHTML = '<div class="rc-game rc-game--' + esc(game) + '"><div class="rc-game__bar"><a class="rc-back" href="#/play">' + RC.icon('back', 18) + '<span>' + esc(gt('g.back')) + '</span></a><h1 class="rc-game__title">' + esc(gt('g.' + game)) + '</h1><span class="rc-game__hud" id="rc-hud"></span></div><div class="rc-game__stage" id="rc-stage"><p class="rc-muted">' + esc(gt('g.loading')) + '</p></div></div>';
		var stage = main.querySelector('#rc-stage');
		var hud = main.querySelector('#rc-hud');
		return loadCards(deckId).then(function (cards) {
			if (!stage.isConnected) { return; }
			var need = game === 'memory' ? 3 : 4;
			if (cards.length < need) {
				stage.innerHTML = '<div class="rc-result rc-result--lose">' + F.mascot('think', 120) + '<h2 class="rc-result__title">' + esc(gt('g.need', { n: need })) + '</h2><a class="rc-btn rc-btn--primary" href="#/play">' + esc(gt('g.more')) + '</a></div>';
				return;
			}
			var start = function () { countdown(stage, function () { (game === 'memory' ? memory : game === 'lightning' ? lightning : boss)(stage, hud, cards, start); }); };
			start();
		});
	}

	function countdown(stage, go) {
		var n = 3;
		stage.innerHTML = '<div class="rc-countdown"><span id="rc-cd">' + esc(gt('g.ready')) + '</span></div>';
		var el = stage.querySelector('#rc-cd');
		F.sound('tick');
		every(function () {
			if (!el.isConnected) { return; }
			if (n === 0) { stopAll(); go(); return; }
			el.textContent = String(n); el.classList.remove('is-pop'); void el.offsetWidth; el.classList.add('is-pop');
			F.sound('tick'); n--;
		}, 600);
	}

	/* ----------------------------------------------------------- memory */

	function memory(stage, hud, cards, restart) {
		var pairs = sample(cards, Math.min(6, cards.length));
		var tiles = [];
		pairs.forEach(function (c) { tiles.push({ id: c.id, text: c.q, kind: 'q' }); tiles.push({ id: c.id, text: c.a, kind: 'a' }); });
		tiles = shuffle(tiles);
		var moves = 0, matched = 0, first = null, lock = false, t0 = Date.now(), done = false;
		var cols = tiles.length <= 6 ? 3 : 4;
		stage.innerHTML = '<div class="rc-memory" style="--cols:' + cols + '">' + tiles.map(function (t, i) {
			return '<button type="button" class="rc-tile3d" data-i="' + i + '" aria-label="?"><span class="rc-tile3d__in"><span class="rc-tile3d__front">?</span><span class="rc-tile3d__back rc-tile3d__back--' + t.kind + '">' + esc(t.text) + '</span></span></button>';
		}).join('') + '</div>';
		function setHud() { hud.innerHTML = '<span>' + esc(gt('g.moves')) + ' <b>' + moves + '</b></span><span>⏱ <b>' + Math.floor((Date.now() - t0) / 1000) + 's</b></span>'; }
		setHud();
		every(function () { if (!done) { setHud(); } }, 500);
		var els = stage.querySelectorAll('.rc-tile3d');
		Array.prototype.forEach.call(els, function (el) {
			el.addEventListener('click', function () {
				var i = Number(el.getAttribute('data-i'));
				if (lock || done || el.classList.contains('is-up') || el.classList.contains('is-done')) { return; }
				el.classList.add('is-up'); F.sound('flip'); F.haptic(8);
				if (first === null) { first = i; return; }
				var a = tiles[first], b = tiles[i], elA = els[first];
				moves++; setHud();
				if (a.id === b.id && a.kind !== b.kind) {
					matched++;
					lock = true;
					later(function () { elA.classList.add('is-done'); el.classList.add('is-done'); F.sound('good'); var r = el.getBoundingClientRect(); F.pop('✓', r.left + r.width / 2, r.top, 'is-big'); lock = false; first = null; if (matched === pairs.length) { finish(); } }, 350);
				} else {
					lock = true;
					var f = first; first = null;
					later(function () { elA.classList.remove('is-up'); els[i].classList.remove('is-up'); lock = false; F.sound('hard'); }, 950);
					void f;
				}
			});
		});
		function finish() {
			done = true;
			var n = pairs.length;
			var s = moves <= n + 2 ? 3 : moves <= n * 2 ? 2 : 1;
			var xp = 15 + s * 10;
			F.gameDone('memory', xp, { stars: s, win: true, score: s });
			later(function () {
				result(stage, { win: true, title: gt('g.win'), stars: s, xp: xp, line: gt('g.moves') + ': ' + moves + ' · ' + Math.floor((Date.now() - t0) / 1000) + 's', again: restart });
				hud.innerHTML = '';
			}, 500);
		}
	}

	/* --------------------------------------------------------- lightning */

	function lightning(stage, hud, cards, restart) {
		var TOTAL = 60;
		var left = TOTAL, score = 0, combo = 0, over = false, cur = null, t0 = Date.now(), bonusMs = 0;
		stage.innerHTML = '<div class="rc-light"><div class="rc-timebar"><i id="rc-tb"></i></div>' +
			'<div class="rc-light__card"><p class="rc-light__q" id="rc-lq"></p><p class="rc-light__a" id="rc-la"></p></div>' +
			'<div class="rc-light__btns"><button type="button" class="rc-btn rc-btn--lg rc-btn--no" data-v="0">✗ ' + esc(gt('g.false')) + '</button><button type="button" class="rc-btn rc-btn--lg rc-btn--yes" data-v="1">✓ ' + esc(gt('g.true')) + '</button></div>' +
			'<p class="rc-muted rc-light__hint">← / →</p></div>';
		var lq = stage.querySelector('#rc-lq'), la = stage.querySelector('#rc-la'), tb = stage.querySelector('#rc-tb');
		function next() {
			var c = cards[(Math.random() * cards.length) | 0];
			var truth = Math.random() < 0.5;
			var shown = c.a;
			if (!truth) { var others = cards.filter(function (x) { return x.id !== c.id && x.a !== c.a; }); shown = others[(Math.random() * others.length) | 0].a; }
			cur = { truth: truth };
			lq.textContent = c.q; la.textContent = shown;
			var card = stage.querySelector('.rc-light__card'); card.classList.remove('is-in'); void card.offsetWidth; card.classList.add('is-in');
		}
		function setHud() { hud.innerHTML = '<span>' + esc(gt('g.score')) + ' <b>' + score + '</b></span><span>⏱ <b>' + Math.max(0, Math.ceil(left)) + 's</b></span>'; }
		function answer(v) {
			if (over || !cur) { return; }
			var ok = (v === 1) === cur.truth;
			var btn = stage.querySelector('[data-v="' + v + '"]');
			var r = btn ? btn.getBoundingClientRect() : null;
			if (ok) {
				combo++; score += 1 + Math.floor(combo / 5); F.sound(combo % 5 === 0 ? 'combo' : 'good'); F.haptic(8);
				if (r) { F.pop('+' + (1 + Math.floor(combo / 5)), r.left + r.width / 2, r.top - 10, combo >= 5 ? 'is-big' : ''); }
				if (combo % 5 === 0) { bonusMs += 2000; F.pop('+2s', window.innerWidth / 2, 120, 'is-big'); }
			} else {
				combo = 0; bonusMs -= 3000; F.sound('again'); F.haptic(30);
				stage.querySelector('.rc-light__card').classList.add('is-shake'); later(function () { var c = stage.querySelector('.rc-light__card'); if (c) { c.classList.remove('is-shake'); } }, 350);
				if (r) { F.pop('−3s', r.left + r.width / 2, r.top - 10, 'is-dim'); }
			}
			if (combo >= 2) { stage.querySelector('.rc-light').setAttribute('data-combo', combo); }
			setHud(); next();
		}
		Array.prototype.forEach.call(stage.querySelectorAll('[data-v]'), function (b) { b.addEventListener('click', function () { answer(Number(b.getAttribute('data-v'))); }); });
		onKeys(function (e) { if (e.key === 'ArrowRight' || e.key === 'j' || e.key === 'v') { answer(1); } else if (e.key === 'ArrowLeft' || e.key === 'f' || e.key === 'k') { answer(0); } });
		next(); setHud();
		every(function () {
			if (over) { return; }
			left = TOTAL - (Date.now() - t0 - bonusMs) / 1000;
			tb.style.width = Math.max(0, Math.min(100, left / TOTAL * 100)) + '%';
			if (left <= 10 && Math.ceil(left) !== lightning._last) { lightning._last = Math.ceil(left); F.sound('tick'); tb.classList.add('is-low'); }
			setHud();
			if (left <= 0) { finish(); }
		}, 100);
		function finish() {
			over = true; hud.innerHTML = '';
			var s = score >= 26 ? 3 : score >= 18 ? 2 : score >= 8 ? 1 : 0;
			var xp = Math.min(70, 8 + score * 2);
			var prevBest = F.state.games.lightning.best || 0;
			F.gameDone('lightning', xp, { score: score, win: s > 0 });
			result(stage, { win: s > 0, title: gt('g.timesup'), stars: s, xp: xp, line: gt('g.score') + ': ' + score, best: Math.max(prevBest, score), again: restart });
		}
	}

	/* -------------------------------------------------------------- boss */

	var BOSSES = ['🐉', '👾', '🦖', '🧟', '👹', '🦑', '🤖', '👻'];
	function boss(stage, hud, cards, restart) {
		var qs = sample(cards, Math.min(10, cards.length));
		var hp = qs.length, max = hp, hearts = 3, idx = 0, busy = false, hits = 0;
		var emoji = BOSSES[(Math.random() * BOSSES.length) | 0];
		stage.innerHTML = '<div class="rc-boss"><div class="rc-boss__arena"><div class="rc-boss__sprite" id="rc-bs">' + emoji + '</div>' +
			'<div class="rc-hpbar" aria-label="' + esc(gt('g.boss.hp')) + '"><i id="rc-hp"></i></div></div>' +
			'<div class="rc-boss__q"><p id="rc-bq"></p></div><div class="rc-boss__opts" id="rc-bo"></div></div>';
		var sprite = stage.querySelector('#rc-bs'), bar = stage.querySelector('#rc-hp'), bq = stage.querySelector('#rc-bq'), bo = stage.querySelector('#rc-bo');
		function setHud() { hud.innerHTML = '<span class="rc-hearts">' + [0, 1, 2].map(function (i) { return '<span class="' + (i < hearts ? 'is-on' : 'is-off') + '">❤️</span>'; }).join('') + '</span>'; bar.style.width = (hp / max * 100) + '%'; }
		function ask() {
			if (hp <= 0) { return win(); }
			if (hearts <= 0) { return lose(); }
			var c = qs[idx % qs.length]; idx++;
			var wrong = sample(cards.filter(function (x) { return x.id !== c.id && x.a !== c.a; }), Math.min(3, cards.length - 1));
			var opts = shuffle([{ t: c.a, ok: true }].concat(wrong.map(function (w) { return { t: w.a, ok: false }; })));
			bq.textContent = c.q;
			bo.innerHTML = opts.map(function (o, i) { return '<button type="button" class="rc-opt" data-ok="' + (o.ok ? 1 : 0) + '"><kbd>' + (i + 1) + '</kbd><span>' + esc(o.t) + '</span></button>'; }).join('');
			busy = false;
			Array.prototype.forEach.call(bo.querySelectorAll('.rc-opt'), function (b, i) { b.addEventListener('click', function () { pick(b); }); b._i = i; });
			setHud();
		}
		function pick(b) {
			if (busy) { return; }
			busy = true;
			var ok = b.getAttribute('data-ok') === '1';
			var r = b.getBoundingClientRect();
			Array.prototype.forEach.call(bo.querySelectorAll('.rc-opt'), function (x) { if (x.getAttribute('data-ok') === '1') { x.classList.add('is-right'); } });
			if (ok) {
				hp--; hits++; b.classList.add('is-ok'); F.sound('hit'); F.haptic(20);
				sprite.classList.remove('is-hit'); void sprite.offsetWidth; sprite.classList.add('is-hit');
				F.pop(gt('g.hit'), window.innerWidth / 2, 160, 'is-big');
			} else {
				hearts--; b.classList.add('is-bad'); F.sound('again'); F.haptic(40);
				stage.querySelector('.rc-boss').classList.add('is-shake'); later(function () { var s = stage.querySelector('.rc-boss'); if (s) { s.classList.remove('is-shake'); } }, 400);
				F.pop(gt('g.ouch'), r.left + r.width / 2, r.top, 'is-dim');
			}
			setHud();
			later(ask, ok ? 800 : 1300);
		}
		onKeys(function (e) { var n = Number(e.key); if (n >= 1 && n <= 4) { var b = bo.querySelectorAll('.rc-opt')[n - 1]; if (b) { pick(b); } } });
		function win() {
			sprite.classList.add('is-dead');
			var xp = 30 + hearts * 10;
			F.gameDone('boss', xp, { win: true, score: hits });
			later(function () { hud.innerHTML = ''; result(stage, { win: true, title: gt('g.win'), stars: hearts, xp: xp, line: emoji + ' ✕', again: restart }); }, 900);
		}
		function lose() {
			var xp = 8 + hits * 2;
			F.gameDone('boss', xp, { win: false, score: hits });
			hud.innerHTML = '';
			result(stage, { win: false, title: gt('g.lose'), xp: xp, line: emoji + ' ' + (max - hp) + '/' + max, again: restart });
		}
		ask();
	}

	RC.games = { hub: viewHub, play: viewGame, stop: stopAll };
	void TT_REF;
})();
