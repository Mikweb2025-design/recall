/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — the fun layer: XP, levels, streaks, daily quests, achievements,
 * confetti, sounds and the mascot. Everything is derived from the server
 * statistics plus a small per-browser profile (game XP, quests, preferences).
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.core || RC.fun) {
		return;
	}
	var esc = RC.esc;
	var KEY = 'rc.fun.v1';
	var reduced = false;
	try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ignore */ }

	/* ------------------------------------------------------------ strings */

	var TT = {
		'greet.morning': ['Good morning', 'Guten Morgen', 'Buongiorno'],
		'greet.day': ['Hello', 'Hallo', 'Ciao'],
		'greet.evening': ['Good evening', 'Guten Abend', 'Buonasera'],
		'greet.night': ['Still up?', 'Noch wach?', 'Ancora in piedi?'],
		'hero.due': ['{n} cards are waiting for you', '{n} Karten warten auf dich', '{n} carte ti aspettano'],
		'hero.none': ['All caught up! Time for a game?', 'Alles erledigt! Lust auf ein Spiel?', 'Tutto fatto! Facciamo una partita?'],
		'hero.review': ['Start review', 'Wiederholung starten', 'Inizia il ripasso'],
		'hero.play': ['Play a game', 'Spiel starten', 'Gioca'],
		'hero.dueN': ['cards waiting for you', 'Karten warten auf dich', 'carte ti aspettano'],
		'hero.lens': ['Reading Lens', 'Leselupe', 'Lente di lettura'],
		'hero.clock': ['Memory Clock', 'Gedächtnisuhr', 'Orologio della memoria'],
		'hero.garden': ['Memory Garden', 'Gedächtnisgarten', 'Giardino della memoria'],
		'hero.runway': ['Exam Runway', 'Prüfungs-Rampe', 'Pista d’esame'],
		'hero.examIn': ['{title} in {n} days', '{title} in {n} Tagen', '{title} tra {n} giorni'],
		'level': ['Level {n}', 'Level {n}', 'Livello {n}'],
		'toNext': ['{n} XP to level {l}', 'Noch {n} XP bis Level {l}', 'Ancora {n} XP al livello {l}'],
		'streak': ['{n}-day streak', '{n} Tage in Folge', '{n} giorni di fila'],
		'streak.one': ['1-day streak', '1 Tag in Folge', '1 giorno di fila'],
		'streak0': ['Start your streak today', 'Starte heute deine Serie', 'Inizia oggi la tua serie'],
		'quests': ['Daily quests', 'Tagesmissionen', 'Missioni del giorno'],
		'q.reviews': ['Answer {n} cards', 'Beantworte {n} Karten', 'Rispondi a {n} carte'],
		'q.game': ['Play one mini-game', 'Spiele ein Minispiel', 'Gioca a un minigioco'],
		'q.combo': ['Reach a 5x combo', 'Erreiche eine 5er-Serie', 'Fai una combo da 5'],
		'q.done': ['Quest complete! +{n} XP', 'Mission erfüllt! +{n} XP', 'Missione completata! +{n} XP'],
		'combo': ['Combo x{n}', 'Serie x{n}', 'Combo x{n}'],
		'levelup': ['Level up!', 'Level up!', 'Livello superiore!'],
		'levelup.cta': ['Keep going', 'Weiter so', 'Avanti così'],
		'badge.new': ['New achievement: {name}', 'Neuer Erfolg: {name}', 'Nuovo traguardo: {name}'],
		'badges': ['Achievements', 'Erfolge', 'Traguardi'],
		'badges.sub': ['Collect them all. Every card you learn counts.', 'Sammle sie alle. Jede gelernte Karte zählt.', 'Collezionali tutti. Ogni carta che impari conta.'],
		'locked': ['Locked', 'Gesperrt', 'Bloccato'],
		'nav.play': ['Play', 'Spielen', 'Gioca'],
		'nav.badges': ['Achievements', 'Erfolge', 'Traguardi'],
		'sound.on': ['Sound on', 'Ton an', 'Suoni attivi'],
		'sound.off': ['Sound off', 'Ton aus', 'Suoni spenti'],
		'done.great': ['Great job!', 'Stark!', 'Grande!'],
		'done.xp': ['+{n} XP', '+{n} XP', '+{n} XP'],
		'stat.reviews': ['Reviews', 'Wiederholungen', 'Ripassi'],
		'stat.streak': ['Best streak', 'Beste Serie', 'Serie migliore'],
		'stat.accuracy': ['Accuracy', 'Trefferquote', 'Precisione'],
		'stat.games': ['Games played', 'Spiele gespielt', 'Partite giocate'],
		'bests': ['Personal bests', 'Persönliche Rekorde', 'Record personali'],
		'chest': ['Daily chest', 'Tageskiste', 'Scrigno del giorno'],
		'chest.open': ['Open it!', 'Aufmachen!', 'Aprilo!'],
		'chest.got': ['You found: {s} and {n} XP!', 'Du hast gefunden: {s} und {n} XP!', 'Hai trovato: {s} e {n} XP!'],
		'chest.come': ['Come back tomorrow for a new chest.', 'Komm morgen für eine neue Kiste wieder.', 'Torna domani per un nuovo scrigno.'],
		'stickers': ['Sticker album', 'Stickeralbum', 'Album delle figurine'],
		'stickers.sub': ['Open the daily chest to collect all of them.', 'Öffne die Tageskiste und sammle alle.', 'Apri lo scrigno ogni giorno e collezionale tutte.'],
		'world': ['Play world', 'Spielwelt', 'Mondo di gioco'],
		'world.auto': ['Automatic (by school type)', 'Automatisch (nach Schulform)', 'Automatico (in base alla scuola)'],
		'world.kids': ['Adventure (primary school)', 'Abenteuer (Grundschule)', 'Avventura (primaria)'],
		'world.teen': ['Arena (secondary school)', 'Arena (weiterführende Schule)', 'Arena (scuola secondaria)'],
		'world.pro': ['Focus (upper secondary, vocational, university)', 'Fokus (Oberstufe, Beruf, Uni)', 'Focus (superiori, professionale, università)'],
		'focus': ['Focus timer', 'Fokus-Timer', 'Timer di concentrazione'],
		'focus.start': ['Focus 25 min', 'Fokus 25 Min.', 'Focus 25 min'],
		'focus.break': ['Break! Stand up, drink water.', 'Pause! Aufstehen, Wasser trinken.', 'Pausa! Alzati, bevi acqua.'],
		'focus.done': ['Focus session complete: +15 XP', 'Fokus-Runde geschafft: +15 XP', 'Sessione di focus completata: +15 XP'],
		'focus.stop': ['Stop', 'Stopp', 'Stop'],
		'cheer.10': ['Ten cards! 🎉', 'Zehn Karten! 🎉', 'Dieci carte! 🎉'],
		'cheer.25': ['25 cards – you are flying! 🚀', '25 Karten – du fliegst! 🚀', '25 carte – voli! 🚀'],
		'cheer.50': ['50 cards! Legend! 👑', '50 Karten! Legende! 👑', '50 carte! Leggenda! 👑'],
		'cheer.100': ['100 cards in one go! 🏆', '100 Karten am Stück! 🏆', '100 carte di fila! 🏆'],
		'titles.kids': [
			'Explorer|Scout|Treasure hunter|Little genius|Star kid|Wizard|Dragon rider|Hero|Champion|Legend',
			'Entdecker|Spürnase|Schatzsucher|Kleines Genie|Sternenkind|Zauberer|Drachenreiter|Held|Champion|Legende',
			'Esploratore|Segugio|Cercatore di tesori|Piccolo genio|Stellina|Mago|Cavalcadraghi|Eroe|Campione|Leggenda'
		],
		'titles.pro': [
			'Newcomer|First-year|Junior|Associate|Specialist|Senior|Expert|Master|Principal|Professor',
			'Einsteiger|Erstsemester|Junior|Fachkraft|Spezialist|Senior|Experte|Meister|Principal|Professor',
			'Principiante|Matricola|Junior|Addetto|Specialista|Senior|Esperto|Maestro|Principal|Professore'
		],
		'titles': [
			'Rookie|Apprentice|Student|Scholar|Brainiac|Sage|Mastermind|Genius|Legend|Memory God',
			'Neuling|Lehrling|Schüler|Gelehrter|Schlauberger|Weiser|Meisterhirn|Genie|Legende|Gedächtnisgott',
			'Novizio|Apprendista|Studente|Studioso|Cervellone|Saggio|Mente fine|Genio|Leggenda|Dio della memoria'
		]
	};

	function li() {
		var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'en';
		return l === 'de' ? 1 : l === 'it' ? 2 : 0;
	}
	function ft(key, vars) {
		var row = TT[key];
		var s = row ? (row[li()] || row[0]) : key;
		if (vars) {
			Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); });
		}
		return s;
	}
	function num(n) { return RC.fmt && RC.fmt.number ? RC.fmt.number(n) : String(n); }

	/* ------------------------------------------------------------ profile */

	function today() {
		var d = new Date();
		return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
	}
	function freshProfile() {
		return {
			bonus: 0, sound: true, level: 0, badges: [],
			games: { memory: { plays: 0, best: 0 }, lightning: { plays: 0, best: 0 }, boss: { plays: 0, wins: 0, best: 0 } },
			quest: { day: today(), reviews: 0, games: 0, combo: 0, claimed: {} }
		};
	}
	var P = (function () {
		var p = freshProfile();
		try {
			var raw = window.localStorage.getItem(KEY);
			if (raw) {
				var s = JSON.parse(raw);
				p = Object.assign(p, s);
				p.games = Object.assign(freshProfile().games, s.games || {});
				p.quest = Object.assign(freshProfile().quest, s.quest || {});
			}
		} catch (e) { /* ignore */ }
		return p;
	})();
	function save() {
		try { window.localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* ignore */ }
	}
	function questDay() {
		if (P.quest.day !== today()) {
			P.quest = { day: today(), reviews: 0, games: 0, combo: 0, claimed: {} };
			save();
		}
	}

	var profile = { schoolType: '', grade: '', world: 'auto', nick: '' };
	var WORLDS = ['kids', 'teen', 'pro'];
	function worldOf() {
		var w = profile.world && profile.world !== 'auto' ? profile.world : '';
		if (w) { return w; }
		var t = profile.schoolType, g = Number(profile.grade) || 0;
		if (!t) { return 'teen'; }
		if (t === 'grundschule' || (t === 'foerderschule' && g <= 4)) { return 'kids'; }
		if (t === 'oberstufe_beruf' || t === 'berufsschule' || t === 'uni' || t === 'weiterbildung' || g >= 11) { return 'pro'; }
		return 'teen';
	}
	function applyWorld() {
		var w = worldOf();
		document.documentElement.setAttribute('data-rc-world', w);
		return w;
	}
	function loadProfile() {
		return RC.api.get('/api/settings', { silent: true }).then(function (s) {
			profile = { schoolType: s.schoolType || '', grade: s.grade || '', world: s.world || 'auto', nick: s.nick || '' };
			applyWorld();
			return profile;
		}).catch(function () { return profile; });
	}

	var stats = { reviews: 0, correct: 0, streak: 0, longest: 0, loaded: false };
	var session = { xp: 0, combo: 0, best: 0 };

	function refresh() {
		return RC.api.get('/api/stats', { silent: true }).then(function (d) {
			d = d || {};
			var tot = d.totals || {};
			var st = d.streak || {};
			stats.reviews = Number(tot.reviews) || 0;
			stats.correct = Number(tot.correct) || 0;
			stats.streak = Number(st.current) || Number(d.streakDays) || 0;
			stats.longest = Number(st.longest) || Number(d.longestStreak) || 0;
			stats.loaded = true;
			session.xp = 0;
			var lv = levelOf(xpTotal());
			if (!P.level) { P.level = lv; save(); }
			return stats;
		}).catch(function () { return stats; });
	}

	function xpTotal() { return stats.reviews * 8 + stats.correct * 2 + P.bonus + session.xp; }
	function floorXp(l) { return 25 * l * (l - 1); }
	function levelOf(xp) { return Math.max(1, Math.floor(0.5 + Math.sqrt(0.25 + xp / 25))); }
	function titleOf(l) {
		var w = worldOf();
		var key = w === 'kids' ? 'titles.kids' : w === 'pro' ? 'titles.pro' : 'titles';
		var arr = TT[key][li()].split('|');
		return arr[Math.min(arr.length - 1, Math.floor((l - 1) / 2))];
	}
	function levelInfo() {
		var xp = xpTotal();
		var l = levelOf(xp);
		var a = floorXp(l);
		var b = floorXp(l + 1);
		return { xp: xp, level: l, into: xp - a, span: b - a, pct: Math.max(0, Math.min(1, (xp - a) / (b - a))), next: b - xp, title: titleOf(l) };
	}

	/* ------------------------------------------------------------- sound */

	var actx = null;
	function ctx() {
		if (!P.sound) { return null; }
		/* Browsers only allow audio after a tap or key press; before that stay silent instead of logging warnings. */
		if (!actx && navigator.userActivation && !navigator.userActivation.hasBeenActive) { return null; }
		try {
			actx = actx || new (window.AudioContext || window.webkitAudioContext)();
			if (actx.state === 'suspended') { actx.resume(); }
		} catch (e) { actx = null; }
		return actx;
	}
	function tone(freq, start, dur, type, vol) {
		var c = ctx();
		if (!c) { return; }
		var o = c.createOscillator();
		var g = c.createGain();
		o.type = type || 'sine';
		o.frequency.value = freq;
		var t0 = c.currentTime + start;
		g.gain.setValueAtTime(0.0001, t0);
		g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.015);
		g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
		o.connect(g); g.connect(c.destination);
		o.start(t0); o.stop(t0 + dur + 0.05);
	}
	var SOUNDS = {
		flip: function () { tone(520, 0, 0.06, 'triangle', 0.07); },
		good: function () { tone(523, 0, 0.12); tone(659, 0.08, 0.12); tone(784, 0.16, 0.2); },
		easy: function () { tone(523, 0, 0.1); tone(659, 0.07, 0.1); tone(784, 0.14, 0.1); tone(1047, 0.21, 0.28); },
		hard: function () { tone(440, 0, 0.14, 'triangle'); tone(494, 0.1, 0.18, 'triangle'); },
		again: function () { tone(220, 0, 0.18, 'sawtooth', 0.06); tone(165, 0.12, 0.26, 'sawtooth', 0.06); },
		combo: function () { [659, 784, 988, 1319].forEach(function (f, i) { tone(f, i * 0.06, 0.14, 'square', 0.05); }); },
		level: function () { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * 0.11, 0.2, 'triangle', 0.13); }); },
		win: function () { [392, 523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.09, 0.22, 'triangle', 0.12); }); },
		lose: function () { [330, 262, 196].forEach(function (f, i) { tone(f, i * 0.16, 0.28, 'sawtooth', 0.06); }); },
		tick: function () { tone(880, 0, 0.04, 'square', 0.04); },
		pop: function () { tone(700, 0, 0.05, 'sine', 0.1); tone(1000, 0.04, 0.06, 'sine', 0.08); },
		hit: function () { tone(120, 0, 0.18, 'square', 0.1); tone(90, 0.05, 0.2, 'sawtooth', 0.08); }
	};
	function sound(name) { try { if (SOUNDS[name]) { SOUNDS[name](); } } catch (e) { /* ignore */ } }
	function haptic(ms) { try { if (navigator.vibrate) { navigator.vibrate(ms || 12); } } catch (e) { /* ignore */ } }

	/* ----------------------------------------------------------- confetti */

	var COLORS = ['#f43f5e', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#facc15'];
	function confetti(opts) {
		opts = opts || {};
		var w = document.documentElement.getAttribute('data-rc-world');
		var n = reduced ? 0 : Math.round((opts.count || 120) * (w === 'pro' ? 0.45 : w === 'kids' ? 1.3 : 1));
		if (!n) { return; }
		var cv = document.createElement('canvas');
		cv.className = 'rc-confetti';
		cv.width = window.innerWidth; cv.height = window.innerHeight;
		document.body.appendChild(cv);
		var g = cv.getContext('2d');
		var ox = opts.x === undefined ? cv.width / 2 : opts.x;
		var oy = opts.y === undefined ? cv.height * 0.35 : opts.y;
		var ps = [];
		for (var i = 0; i < n; i++) {
			var a = Math.random() * Math.PI * 2;
			var s = (opts.power || 11) * (0.4 + Math.random());
			ps.push({
				x: ox, y: oy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 5, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
				w: 6 + Math.random() * 7, h: 4 + Math.random() * 6, c: COLORS[(Math.random() * COLORS.length) | 0], life: 1, round: Math.random() < 0.25
			});
		}
		var frames = 0;
		(function tick() {
			frames++;
			g.clearRect(0, 0, cv.width, cv.height);
			var alive = false;
			ps.forEach(function (p) {
				p.vy += 0.32; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.r += p.vr;
				if (frames > 70) { p.life -= 0.02; }
				if (p.life > 0 && p.y < cv.height + 20) {
					alive = true;
					g.save(); g.globalAlpha = Math.max(0, p.life); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c;
					if (p.round) { g.beginPath(); g.arc(0, 0, p.w / 2.4, 0, 7); g.fill(); } else { g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
					g.restore();
				}
			});
			if (alive && frames < 260) { requestAnimationFrame(tick); } else if (cv.parentNode) { cv.parentNode.removeChild(cv); }
		})();
	}
	function pop(text, x, y, cls) {
		var el = document.createElement('span');
		el.className = 'rc-pop' + (cls ? ' ' + cls : '');
		el.textContent = text;
		el.style.left = (x === undefined ? window.innerWidth / 2 : x) + 'px';
		el.style.top = (y === undefined ? window.innerHeight * 0.4 : y) + 'px';
		document.body.appendChild(el);
		window.setTimeout(function () { if (el.parentNode) { el.parentNode.removeChild(el); } }, 1300);
	}

	/* ------------------------------------------------------------ mascot */

	var mid = 0;
	/** "Reco", the flashcard buddy. mood: happy | cheer | sleep | sad | think */
	function mascot(mood, size) {
		mood = mood || 'happy';
		var id = 'rcm' + (++mid);
		var eyes;
		if (mood === 'sleep') {
			eyes = '<path d="M40 58q7 6 14 0M66 58q7 6 14 0" stroke="#0f172a" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
		} else if (mood === 'cheer') {
			eyes = '<path d="M40 60q7-10 14 0M66 60q7-10 14 0" stroke="#0f172a" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
		} else {
			eyes = '<g class="rc-mascot__eyes"><ellipse cx="47" cy="57" rx="6.5" ry="8" fill="#0f172a"/><ellipse cx="73" cy="57" rx="6.5" ry="8" fill="#0f172a"/>' +
				'<circle cx="49.5" cy="53.5" r="2.4" fill="#fff"/><circle cx="75.5" cy="53.5" r="2.4" fill="#fff"/></g>';
		}
		var mouth = mood === 'cheer' ? '<path d="M46 72q14 20 28 0Z" fill="#0f172a"/><path d="M52 80q8 6 16 0" fill="#fb7185"/>' :
			mood === 'sad' ? '<path d="M50 80q10-9 20 0" stroke="#0f172a" stroke-width="3.5" fill="none" stroke-linecap="round"/>' :
			mood === 'sleep' ? '<ellipse cx="60" cy="76" rx="4" ry="3.2" fill="#0f172a"/>' :
			mood === 'think' ? '<path d="M52 76h16" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>' :
			'<path d="M48 72q12 14 24 0" stroke="#0f172a" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
		var extra = mood === 'sleep' ? '<text x="88" y="30" font-size="16" fill="currentColor" opacity=".7" font-weight="700">z</text><text x="98" y="18" font-size="11" fill="currentColor" opacity=".5" font-weight="700">z</text>' :
			mood === 'cheer' ? '<path d="M16 28l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#facc15"/><path d="M102 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f472b6"/>' :
			mood === 'think' ? '<circle cx="96" cy="26" r="3" fill="currentColor" opacity=".5"/><circle cx="104" cy="16" r="4.5" fill="currentColor" opacity=".5"/>' : '';
		return '<svg class="rc-mascot rc-mascot--' + mood + '" viewBox="0 0 120 124" width="' + (size || 96) + '" height="' + (size || 96) + '" role="img" aria-hidden="true">' +
			'<defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2dd4bf"/><stop offset="1" stop-color="#7c3aed"/></linearGradient>' +
			'<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e0f2fe"/></linearGradient></defs>' +
			'<ellipse cx="60" cy="118" rx="30" ry="4.5" fill="#0f172a" opacity=".16"/>' +
			'<g class="rc-mascot__body"><rect x="22" y="14" width="76" height="98" rx="22" fill="url(#' + id + 'a)" transform="rotate(-4 60 63)" opacity=".55"/>' +
			'<rect x="22" y="14" width="76" height="98" rx="22" fill="url(#' + id + 'a)"/>' +
			'<rect x="29" y="21" width="62" height="84" rx="16" fill="url(#' + id + 'b)"/>' +
			eyes + '<ellipse cx="38" cy="70" rx="6" ry="4" fill="#fb7185" opacity=".55"/><ellipse cx="82" cy="70" rx="6" ry="4" fill="#fb7185" opacity=".55"/>' + mouth +
			'<rect x="40" y="106" width="12" height="9" rx="4.5" fill="#6d28d9"/><rect x="68" y="106" width="12" height="9" rx="4.5" fill="#6d28d9"/></g>' + extra + '</svg>';
	}

	/* ------------------------------------------------------------ badges */

	var B = [
		['first', '🌱', ['First steps', 'Erste Schritte', 'Primi passi'], ['Answer your first card', 'Beantworte deine erste Karte', 'Rispondi alla prima carta'], function (c) { return c.reviews >= 1; }],
		['r50', '📚', ['Bookworm', 'Bücherwurm', 'Topo di biblioteca'], ['50 reviews', '50 Wiederholungen', '50 ripassi'], function (c) { return c.reviews >= 50; }],
		['r250', '🧠', ['Brain gains', 'Hirnmuskel', 'Cervello in forma'], ['250 reviews', '250 Wiederholungen', '250 ripassi'], function (c) { return c.reviews >= 250; }],
		['r1000', '🚀', ['Rocket scholar', 'Raketen-Schüler', 'Studente razzo'], ['1,000 reviews', '1.000 Wiederholungen', '1.000 ripassi'], function (c) { return c.reviews >= 1000; }],
		['s3', '🔥', ['On fire', 'In Fahrt', 'Sul pezzo'], ['3-day streak', '3 Tage in Folge', '3 giorni di fila'], function (c) { return c.longest >= 3; }],
		['s7', '☄️', ['Unstoppable', 'Unaufhaltsam', 'Inarrestabile'], ['7-day streak', '7 Tage in Folge', '7 giorni di fila'], function (c) { return c.longest >= 7; }],
		['s30', '👑', ['Streak royalty', 'Serien-König', 'Re della serie'], ['30-day streak', '30 Tage in Folge', '30 giorni di fila'], function (c) { return c.longest >= 30; }],
		['acc', '🎯', ['Sharpshooter', 'Scharfschütze', 'Cecchino'], ['90% accuracy over 100+ reviews', '90 % Quote bei 100+ Wiederholungen', '90% di precisione su 100+ ripassi'], function (c) { return c.reviews >= 100 && c.correct / c.reviews >= 0.9; }],
		['l5', '⭐', ['Rising star', 'Aufsteiger', 'Stella nascente'], ['Reach level 5', 'Erreiche Level 5', 'Raggiungi il livello 5'], function (c) { return c.level >= 5; }],
		['l10', '💎', ['Diamond mind', 'Diamant-Hirn', 'Mente di diamante'], ['Reach level 10', 'Erreiche Level 10', 'Raggiungi il livello 10'], function (c) { return c.level >= 10; }],
		['g1', '🎮', ['Player one', 'Spieler eins', 'Giocatore uno'], ['Play your first mini-game', 'Spiele dein erstes Minispiel', 'Gioca il tuo primo minigioco'], function (c) { return c.plays >= 1; }],
		['mem', '🧩', ['Perfect memory', 'Perfektes Gedächtnis', 'Memoria perfetta'], ['Finish Memory with 3 stars', 'Memory mit 3 Sternen', 'Memory con 3 stelle'], function (c) { return c.memStars >= 3; }],
		['lit', '⚡', ['Lightning', 'Blitzgescheit', 'Fulmine'], ['Score 15+ in Lightning', '15+ Punkte bei Blitz', '15+ punti a Lampo'], function (c) { return c.lightBest >= 15; }],
		['boss', '🐉', ['Dragon slayer', 'Drachentöter', 'Ammazzadraghi'], ['Defeat a boss', 'Besiege einen Boss', 'Sconfiggi un boss'], function (c) { return c.bossWins >= 1; }],
		['combo', '🌈', ['Combo master', 'Kombo-Meister', 'Maestro di combo'], ['Reach a 10x combo', '10er-Serie erreichen', 'Combo da 10'], function (c) { return c.combo >= 10; }],
		['night', '🌙', ['Night owl', 'Nachteule', 'Gufo notturno'], ['Review after 10 pm', 'Wiederhole nach 22 Uhr', 'Ripassa dopo le 22'], function (c) { return c.night; }]
	];
	function badgeCtx() {
		var l = levelInfo();
		return {
			reviews: stats.reviews, correct: stats.correct, longest: Math.max(stats.longest, stats.streak), level: l.level,
			plays: P.games.memory.plays + P.games.lightning.plays + P.games.boss.plays,
			memStars: P.games.memory.stars || 0, lightBest: P.games.lightning.best, bossWins: P.games.boss.wins, combo: P.maxCombo || 0, night: !!P.night
		};
	}
	function checkBadges() {
		var c = badgeCtx();
		B.forEach(function (b) {
			if (P.badges.indexOf(b[0]) < 0 && b[4](c)) {
				P.badges.push(b[0]);
				save();
				window.setTimeout(function () {
					RC.toast(ft('badge.new', { name: b[1] + ' ' + b[2][li()] }), 'success');
					sound('combo'); confetti({ count: 50, power: 8 });
				}, 600);
			}
		});
	}

	/* ------------------------------------------------------------ events */

	function levelUp(l) {
		P.level = l; save();
		sound('level'); confetti({ count: 220, power: 14 });
		var wrap = document.createElement('div');
		wrap.className = 'rc-overlay';
		wrap.innerHTML = '<div class="rc-overlay__card" role="dialog" aria-modal="true" aria-label="' + esc(ft('levelup')) + '">' + mascot('cheer', 140) +
			'<p class="rc-overlay__eyebrow">' + esc(ft('levelup')) + '</p>' +
			'<h2 class="rc-overlay__title">' + esc(ft('level', { n: l })) + '</h2>' +
			'<p class="rc-overlay__sub">' + esc(titleOf(l)) + '</p>' +
			'<button type="button" class="rc-btn rc-btn--primary rc-btn--lg">' + esc(ft('levelup.cta')) + '</button></div>';
		document.body.appendChild(wrap);
		var btn = wrap.querySelector('button');
		btn.focus();
		function close() { document.removeEventListener('keydown', onKey); wrap.classList.add('is-out'); window.setTimeout(function () { if (wrap.parentNode) { wrap.parentNode.removeChild(wrap); } }, 250); }
		function onKey(e) { if (e.key === 'Escape') { close(); } }
		document.addEventListener('keydown', onKey);
		btn.addEventListener('click', close);
	}

	var comboEl = null;
	function comboChip(n) {
		if (!comboEl) {
			comboEl = document.createElement('div');
			comboEl.className = 'rc-combo';
			comboEl.setAttribute('aria-hidden', 'true');
			document.body.appendChild(comboEl);
		}
		if (n < 2) { comboEl.classList.remove('is-on'); return; }
		comboEl.innerHTML = '<span class="rc-combo__flame">🔥</span> ' + esc(ft('combo', { n: n }));
		comboEl.classList.remove('is-on'); void comboEl.offsetWidth; comboEl.classList.add('is-on');
	}
	function hideCombo() { if (comboEl) { comboEl.classList.remove('is-on'); } }

	function claim(id, xp) {
		if (P.quest.claimed[id]) { return; }
		P.quest.claimed[id] = true; P.bonus += xp; save();
		RC.toast(ft('q.done', { n: xp }), 'success');
		sound('win'); confetti({ count: 90, power: 10 });
	}
	function questCheck() {
		questDay();
		if (P.quest.reviews >= 15) { claim('reviews', 25); }
		if (P.quest.games >= 1) { claim('game', 25); }
		if (P.quest.combo >= 5) { claim('combo', 25); }
	}

	var MAP = { 1: ['again', 2], 2: ['hard', 6], 3: ['good', 10], 4: ['easy', 12] };
	/** Called by the review session after every saved answer. */
	function answered(rating, anchor) {
		questDay();
		var m = MAP[rating] || MAP[3];
		sound(m[0]);
		haptic(rating === 1 ? 30 : 10);
		var gain = m[1];
		session.xp += gain;
		session.count = (session.count || 0) + 1;
		if ({ 10: 1, 25: 1, 50: 1, 100: 1 }[session.count]) {
			window.setTimeout(function () { pop(ft('cheer.' + session.count), undefined, window.innerHeight * 0.3, 'is-big'); confetti({ count: 40 + session.count, power: 8 }); sound('combo'); }, 350);
		}
		P.quest.reviews++;
		if (rating >= 3) { session.combo++; } else if (rating === 1) { session.combo = 0; }
		session.best = Math.max(session.best, session.combo);
		P.quest.combo = Math.max(P.quest.combo, session.combo);
		P.maxCombo = Math.max(P.maxCombo || 0, session.combo);
		if (new Date().getHours() >= 22 || new Date().getHours() < 4) { P.night = true; }
		var r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : null;
		pop('+' + gain + ' XP', r ? r.left + r.width / 2 : undefined, r ? r.top : undefined, rating === 1 ? 'is-dim' : '');
		if (rating >= 3 && session.combo >= 2) {
			comboChip(session.combo);
			if (session.combo % 5 === 0) {
				P.bonus += 10; session.xp += 0;
				sound('combo'); confetti({ count: 60, power: 9 });
				pop('+10 XP', undefined, undefined, 'is-big');
			}
		} else { hideCombo(); }
		save();
		var l = levelOf(xpTotal());
		if (l > (P.level || 1)) { levelUp(l); }
		questCheck(); checkBadges();
	}
	function flipped() { sound('flip'); }
	function sessionEnd() { hideCombo(); session.combo = 0; session.count = 0; refresh().then(function () { session.xp = 0; }); }

	/** Mini-games report here: gameId, xp earned, extra (stars/best). */
	function gameDone(id, xp, extra) {
		questDay();
		extra = extra || {};
		var g = P.games[id] || (P.games[id] = { plays: 0, best: 0 });
		g.plays++;
		if (extra.score !== undefined) { g.best = Math.max(g.best || 0, extra.score); }
		if (extra.win) { g.wins = (g.wins || 0) + 1; }
		if (extra.stars !== undefined) { g.stars = Math.max(g.stars || 0, extra.stars); }
		P.bonus += xp;
		P.quest.games++;
		save();
		var l = levelOf(xpTotal());
		if (l > (P.level || 1)) { window.setTimeout(function () { levelUp(l); }, 900); }
		questCheck(); checkBadges();
	}

	/* ------------------------------------------------- daily chest & stickers */

	var STICKERS = {
		kids: ['🦊', '🐼', '🐯', '🦉', '🐸', '🦄', '🐙', '🦋', '🐢', '🦖', '🐬', '🦁', '🐰', '🐧', '🦒', '🐝', '🦔', '🐳', '🌈', '⭐', '🚀', '🎈', '🍀', '🏆'],
		teen: ['🎮', '🛹', '🎸', '⚡', '🔥', '💎', '🚀', '🧠', '🏆', '🎯', '🦾', '🌟', '🎧', '🕹️', '🛸', '🧩', '🦅', '🐉', '🌈', '🍕', '⚽', '🎬', '🪐', '👾'],
		pro: ['📚', '🔬', '💡', '🧭', '📐', '🔭', '🧪', '🎓', '📈', '🧠', '⚙️', '🏛️', '🖋️', '🗝️', '🌍', '🔖', '📎', '💎', '🏆', '🕰️', '🧬', '🔑', '📖', '🧮']
	};
	function stickerPool() { return STICKERS[worldOf()] || STICKERS.teen; }
	function chestReady() { P.chestDay = P.chestDay || ''; return P.chestDay !== today(); }
	function openChest() {
		if (!chestReady()) { return; }
		var pool = stickerPool();
		var st = pool[(Math.random() * pool.length) | 0];
		var xp = 15 + ((Math.random() * 26) | 0);
		var wrap = document.createElement('div');
		wrap.className = 'rc-overlay';
		wrap.innerHTML = '<div class="rc-overlay__card rc-chest" role="dialog" aria-modal="true" aria-label="' + esc(ft('chest')) + '"><div class="rc-chest__box" id="rc-chestbox">🎁</div>' +
			'<p class="rc-overlay__eyebrow">' + esc(ft('chest')) + '</p><h2 class="rc-chest__title" id="rc-chestt">…</h2><button type="button" class="rc-btn rc-btn--primary rc-btn--lg" disabled>' + esc(ft('levelup.cta')) + '</button></div>';
		document.body.appendChild(wrap);
		var box = wrap.querySelector('#rc-chestbox'), title = wrap.querySelector('#rc-chestt'), btn = wrap.querySelector('button');
		sound('flip'); box.classList.add('is-shaking');
		window.setTimeout(function () {
			box.classList.remove('is-shaking'); box.textContent = st; box.classList.add('is-open');
			P.chestDay = today(); P.bonus += xp;
			P.stickers = P.stickers || {}; P.stickers[st] = (P.stickers[st] || 0) + 1;
			save(); sound('win'); confetti({ count: 150 });
			title.textContent = ft('chest.got', { s: st, n: xp });
			btn.disabled = false; btn.focus();
			var l = levelOf(xpTotal()); if (l > (P.level || 1)) { window.setTimeout(function () { levelUp(l); }, 500); }
			refreshSidebar();
		}, 1100);
		function closeChest() { if (btn.disabled) { return; } document.removeEventListener('keydown', onChestKey); wrap.classList.add('is-out'); window.setTimeout(function () { if (wrap.parentNode) { wrap.parentNode.removeChild(wrap); } if (RC.app) { RC.app.route(); } }, 250); }
		function onChestKey(e) { if (e.key === 'Escape') { closeChest(); } }
		document.addEventListener('keydown', onChestKey);
		btn.addEventListener('click', closeChest);
	}
	function stickerAlbum() {
		var pool = stickerPool();
		var got = P.stickers || {};
		var n = pool.filter(function (x) { return got[x]; }).length;
		return '<h2 class="rc-h2">🎟️ ' + esc(ft('stickers')) + ' <span class="rc-count">' + n + '/' + pool.length + '</span></h2><p class="rc-sub">' + esc(ft('stickers.sub')) + '</p>' +
			'<div class="rc-album">' + pool.map(function (x) { return '<span class="rc-sticker' + (got[x] ? ' is-got' : '') + '">' + (got[x] ? x : '❔') + (got[x] > 1 ? '<i>×' + got[x] + '</i>' : '') + '</span>'; }).join('') + '</div>';
	}

	/* ------------------------------------------------------------ focus timer */

	var focus = { t: null, left: 0, mode: 'idle', el: null };
	function focusRender() {
		if (!focus.el) { focus.el = document.createElement('div'); focus.el.className = 'rc-focus'; document.body.appendChild(focus.el); }
		if (focus.mode === 'idle') { focus.el.remove(); focus.el = null; return; }
		var m = Math.floor(focus.left / 60), sec = ('0' + (focus.left % 60)).slice(-2);
		focus.el.innerHTML = '<span class="rc-focus__ico">' + (focus.mode === 'work' ? '🎯' : '☕') + '</span><b>' + m + ':' + sec + '</b><button type="button" aria-label="' + esc(ft('focus.stop')) + '">✕</button>';
		focus.el.querySelector('button').addEventListener('click', focusStop);
	}
	function focusStop() { window.clearInterval(focus.t); focus.mode = 'idle'; focusRender(); }
	function focusStart() {
		if (focus.mode !== 'idle') { return; }
		focus.mode = 'work'; focus.left = 25 * 60; focusRender(); sound('pop');
		focus.t = window.setInterval(function () {
			focus.left--;
			if (focus.left <= 0) {
				if (focus.mode === 'work') {
					P.bonus += 15; save(); sound('win'); confetti({ count: 80, power: 9 }); RC.toast(ft('focus.done'), 'success');
					focus.mode = 'break'; focus.left = 5 * 60; refreshSidebar();
				} else { focusStop(); return; }
			}
			focusRender();
		}, 1000);
	}

	var celebrated = {};
	/** Adds mascot, stars, XP and confetti to the end-of-session screen. */
	function decorateSummary(container, summary) {
		var hero = container.querySelector('.rc-done-hero');
		if (!hero || hero.querySelector('.rc-done-fun')) { return; }
		var cards = Number(summary.cards) || 0;
		var acc = cards ? (Number(summary.good) || 0) / cards : 0;
		var s = acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1;
		var xp = cards * 8 + Math.round(cards * acc) * 2;
		var box = document.createElement('div');
		box.className = 'rc-done-fun';
		box.innerHTML = mascot(acc >= 0.7 ? 'cheer' : 'happy', 120) +
			'<div class="rc-stars" aria-label="' + s + '/3">' + [1, 2, 3].map(function (i) { return '<span class="' + (i <= s ? 'is-on' : '') + '" style="animation-delay:' + (i * 0.18) + 's">★</span>'; }).join('') + '</div>' +
			(cards ? '<p class="rc-result__xp">' + esc(ft('done.xp', { n: xp })) + '</p>' : '') +
			(session.best >= 3 ? '<p class="rc-sub">🔥 ' + esc(ft('combo', { n: session.best })) + '</p>' : '');
		hero.insertBefore(box, hero.firstChild);
		var icon = hero.querySelector('.rc-done-icon');
		if (icon) { icon.style.display = 'none'; }
		var key = String(summary.endedAt || summary.deckId);
		if (cards && !celebrated[key]) { celebrated[key] = true; window.setTimeout(function () { sound('win'); confetti({ count: 90 + s * 30 }); }, 250); }
		session.best = 0;
	}

	function toggleSound() {
		P.sound = !P.sound; save();
		if (P.sound) { sound('pop'); }
		return P.sound;
	}

	/* ------------------------------------------------------------- views */

	function greeting() {
		var h = new Date().getHours();
		return ft(h < 5 ? 'greet.night' : h < 12 ? 'greet.morning' : h < 18 ? 'greet.day' : h < 23 ? 'greet.evening' : 'greet.night');
	}
	function ring(pct, label, size) {
		var r = 44, c = 2 * Math.PI * r;
		return '<div class="rc-lvring" style="width:' + size + 'px;height:' + size + 'px"><svg viewBox="0 0 100 100" aria-hidden="true">' +
			'<circle cx="50" cy="50" r="' + r + '" class="rc-lvring__bg"/><circle cx="50" cy="50" r="' + r + '" class="rc-lvring__fg" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - pct)).toFixed(1) + '"/></svg>' +
			'<span class="rc-lvring__n">' + label + '</span></div>';
	}
	function questList() {
		questDay();
		var q = P.quest;
		var items = [
			['reviews', '📖', ft('q.reviews', { n: 15 }), Math.min(15, q.reviews), 15],
			['game', '🎮', ft('q.game'), Math.min(1, q.games), 1],
			['combo', '🔥', ft('q.combo'), Math.min(5, q.combo), 5]
		];
		return '<ul class="rc-quests">' + items.map(function (i) {
			var done = i[3] >= i[4];
			return '<li class="rc-quest' + (done ? ' is-done' : '') + '"><span class="rc-quest__ico">' + (done ? '✅' : i[1]) + '</span>' +
				'<span class="rc-quest__txt">' + esc(i[2]) + '</span>' +
				'<span class="rc-quest__bar"><i style="width:' + Math.round(i[3] / i[4] * 100) + '%"></i></span>' +
				'<span class="rc-quest__n">' + i[3] + '/' + i[4] + '</span></li>';
		}).join('') + '</ul>';
	}
	function examTeaser() {
		try {
			var e = JSON.parse(window.localStorage.getItem('rc.exam.v1') || '{}');
			if (e && e.date) {
				var days = Math.round((new Date(e.date + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 86400000);
				if (days >= 0) {
					return '<a class="rc-chipfun rc-chipfun--exam" href="#/exam">🏁 ' + esc(ft('hero.examIn', { title: e.title || ft('hero.runway'), n: days })) + '</a>';
				}
			}
		} catch (err) { /* ignore */ }
		return '<a class="rc-chipfun" href="#/exam">🏁 ' + esc(ft('hero.runway')) + '</a>';
	}
	function heroHtml(dueTotal) {
		var li_ = levelInfo();
		var mood = dueTotal > 0 ? 'happy' : 'cheer';
		var streak = stats.streak > 0 ? '<span class="rc-chipfun rc-chipfun--fire"><span class="rc-flame">🔥</span>' + esc(stats.streak === 1 ? ft('streak.one') : ft('streak', { n: stats.streak })) + '</span>' : '<span class="rc-chipfun">' + esc(ft('streak0')) + '</span>';
		var acc = stats.reviews ? Math.round(stats.correct / stats.reviews * 100) : 0;
		var dueHtml = dueTotal > 0
			? '<p class="rc-hero__due"><strong>' + esc(num(dueTotal)) + '</strong><span>' + esc(ft('hero.dueN')) + '</span></p>'
			: '<h2 class="rc-hero__title">' + esc(ft('hero.none')) + '</h2>';
		return '<section class="rc-hero rc-hero--v2" aria-label="' + esc(greeting()) + '">' +
			'<div class="rc-hero__blob rc-hero__blob--a"></div><div class="rc-hero__blob rc-hero__blob--b"></div>' +
			'<div class="rc-hero__main">' +
			'<div class="rc-hero__mascot">' + mascot(mood, 96) + '</div>' +
			'<div class="rc-hero__body">' +
			'<p class="rc-hero__hi">' + esc(greeting()) + (RC.config.user ? (/[?!]$/.test(greeting()) ? ' ' : ', ') + '<b>' + esc(RC.config.user) + '</b>' : '') + '</p>' +
			dueHtml +
			'<div class="rc-hero__chips">' + streak +
			'<a class="rc-chipfun rc-chipfun--lvl" href="#/achievements">⭐ ' + esc(ft('level', { n: li_.level })) + ' · ' + esc(li_.title) + '</a>' +
			examTeaser() + '<a class="rc-chipfun" href="#/lens">' + RC.icon('lens', 16) + ' ' + esc(ft('hero.lens')) + '</a><a class="rc-chipfun" href="#/clock">' + RC.icon('dial', 16) + ' ' + esc(ft('hero.clock')) + '</a><a class="rc-chipfun" href="#/garden">' + RC.icon('leaf', 16) + ' ' + esc(ft('hero.garden')) + '</a></div>' +
			'<div class="rc-xpbar" title="' + esc(num(li_.xp) + ' XP') + '"><i style="width:' + Math.round(li_.pct * 100) + '%"></i></div>' +
			'<p class="rc-xpbar__txt">' + esc(num(li_.xp) + ' XP · ' + ft('toNext', { n: num(li_.next), l: li_.level + 1 })) + '</p>' +
			'<div class="rc-hero__cta">' +
			(chestReady() ? '<button type="button" class="rc-btn rc-btn--lg rc-btn--chest" data-chest>🎁 ' + esc(ft('chest')) + '</button>' : '') +
			(worldOf() === 'pro' ? '<button type="button" class="rc-btn rc-btn--lg" data-focus>🎯 ' + esc(ft('focus.start')) + '</button>' : '') +
			(dueTotal > 0 ? '<a class="rc-btn rc-btn--primary rc-btn--lg rc-btn--glow" href="#/review/all">' + esc(ft('hero.review')) + '</a>' : '') +
			'<a class="rc-btn rc-btn--lg rc-btn--fun" href="#/play">🎮 ' + esc(ft('hero.play')) + '</a></div>' +
			'</div>' +
			'<div class="rc-hero__ring">' + ring(acc / 100, acc + '%', 104) + '<small>' + esc(ft('stat.accuracy')) + '</small></div>' +
			'</div>' +
			'<aside class="rc-hero__quests"><h3>' + esc(ft('quests')) + '</h3>' + questList() + '</aside>' +
			'</section>';
	}
	function decorateHome(main) {
		return Promise.all([refresh(), loadProfile()]).then(function () {
			if (!main || !main.isConnected) { return; }
			var decks = (RC.app && RC.app.state && RC.app.state.decks) || [];
			var due = decks.reduce(function (s, d) { var t = d.today || {}; return s + (Number(t.due) || 0) + (Number(t.new) || 0); }, 0);
			var old = main.querySelector('.rc-hero');
			if (old) { old.remove(); }
			var host = document.createElement('div');
			host.innerHTML = heroHtml(due);
			main.insertBefore(host.firstChild, main.firstChild);
			var chestBtn = main.querySelector('[data-chest]'); if (chestBtn) { chestBtn.addEventListener('click', openChest); }
			var focusBtn = main.querySelector('[data-focus]'); if (focusBtn) { focusBtn.addEventListener('click', focusStart); }
			questCheck(); checkBadges();
			refreshSidebar();
		});
	}

	function viewAchievements(main) {
		main.removeAttribute('aria-busy');
		main.innerHTML = '<div class="rc-skeleton-hero"></div>';
		return Promise.all([refresh(), loadProfile()]).then(function () {
			var l = levelInfo();
			var c = badgeCtx();
			var got = B.filter(function (b) { return b[4](c) || P.badges.indexOf(b[0]) >= 0; }).length;
			var acc = stats.reviews ? Math.round(stats.correct / stats.reviews * 100) : 0;
			var plays = c.plays;
			main.innerHTML =
				'<section class="rc-profile">' +
				'<div class="rc-profile__top">' + ring(l.pct, '<small>LV</small>' + l.level, 150) +
				'<div class="rc-profile__who"><p class="rc-eyebrow">' + esc(l.title) + '</p><h1 class="rc-h1">' + esc(RC.config.user || '') + '</h1>' +
				'<div class="rc-xpbar rc-xpbar--lg"><i style="width:' + Math.round(l.pct * 100) + '%"></i></div>' +
				'<p class="rc-xpbar__txt">' + esc(num(l.xp) + ' XP · ' + ft('toNext', { n: num(l.next), l: l.level + 1 })) + '</p>' +
				'<button type="button" class="rc-btn rc-btn--sm" id="rc-sound-toggle">' + (P.sound ? '🔊 ' + esc(ft('sound.on')) : '🔇 ' + esc(ft('sound.off'))) + '</button></div>' +
				'<div class="rc-profile__mascot">' + mascot(got >= 6 ? 'cheer' : 'happy', 130) + '</div></div>' +
				'<div class="rc-tiles rc-tiles--fun">' +
				tile('📖', num(stats.reviews), ft('stat.reviews')) + tile('🔥', num(Math.max(stats.longest, stats.streak)), ft('stat.streak')) +
				tile('🎯', acc + '%', ft('stat.accuracy')) + tile('🎮', num(plays), ft('stat.games')) + '</div>' +
				'<h2 class="rc-h2">' + esc(ft('quests')) + '</h2>' + questList() +
				'<h2 class="rc-h2">' + esc(ft('badges')) + ' <span class="rc-count">' + got + '/' + B.length + '</span></h2><p class="rc-sub">' + esc(ft('badges.sub')) + '</p>' +
				'<div class="rc-badges">' + B.map(function (b) {
					var ok = b[4](c) || P.badges.indexOf(b[0]) >= 0;
					return '<div class="rc-badge-card' + (ok ? ' is-got' : '') + '" title="' + esc(b[3][li()]) + '"><span class="rc-badge-card__ico">' + (ok ? b[1] : '🔒') + '</span>' +
						'<strong>' + esc(b[2][li()]) + '</strong><small>' + esc(b[3][li()]) + '</small></div>';
				}).join('') + '</div>' +
				stickerAlbum() +
				'<h2 class="rc-h2">' + esc(ft('bests')) + '</h2>' +
				'<div class="rc-tiles rc-tiles--fun">' + tile('🧩', P.games.memory.stars ? '★'.repeat(P.games.memory.stars) : '–', 'Memory') +
				tile('⚡', num(P.games.lightning.best), 'Lampo / Blitz') + tile('🐉', num(P.games.boss.wins || 0), 'Boss') + '</div>' +
				'</section>';
			var btn = main.querySelector('#rc-sound-toggle');
			if (btn) { btn.addEventListener('click', function () { var on = toggleSound(); btn.innerHTML = on ? '🔊 ' + esc(ft('sound.on')) : '🔇 ' + esc(ft('sound.off')); }); }
			checkBadges();
			refreshSidebar();
		});
	}
	function tile(ico, v, label) {
		return '<div class="rc-tile rc-tile--fun"><span class="rc-tile__ico">' + ico + '</span><span class="rc-tile__num">' + esc(String(v)) + '</span><span class="rc-tile__label">' + esc(label) + '</span></div>';
	}

	function refreshSidebar() {
		var el = document.getElementById('rc-lvchip');
		if (!el) { return; }
		var l = levelInfo();
		el.innerHTML = '<span class="rc-lvchip__lv">' + l.level + '</span><span class="rc-lvchip__txt"><b>' + esc(l.title) + '</b><span class="rc-xpbar rc-xpbar--mini"><i style="width:' + Math.round(l.pct * 100) + '%"></i></span></span>';
	}
	function mountSidebar() {
		var foot = document.querySelector('.rc-sidebar__foot');
		if (!foot || document.getElementById('rc-lvchip')) { return; }
		var a = document.createElement('a');
		a.id = 'rc-lvchip'; a.className = 'rc-lvchip'; a.href = '#/achievements';
		foot.insertBefore(a, foot.firstChild);
		refreshSidebar();
		refresh().then(refreshSidebar);
	}

	loadProfile();
	RC.fun = {
		t: ft, state: P, stats: stats, session: session, mascot: mascot, confetti: confetti, pop: pop, sound: sound, haptic: haptic,
		answered: answered, flipped: flipped, sessionEnd: sessionEnd, gameDone: gameDone, refresh: refresh, levelInfo: levelInfo,
		decorateHome: decorateHome, decorateSummary: decorateSummary, viewAchievements: viewAchievements, mountSidebar: mountSidebar, toggleSound: toggleSound, titleOf: titleOf,
		xpTotal: xpTotal, loadProfile: loadProfile, applyWorld: applyWorld, worldOf: worldOf, openChest: openChest, focusStart: focusStart, TT: TT, hideCombo: hideCombo, ring: ring
	};
})();
