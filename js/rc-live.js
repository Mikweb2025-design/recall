/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — Live-Quiz: the teacher hosts a timed multiple-choice quiz on a class deck, students join
 * with a 6-digit code on their phones. Light polling (1–1.5 s), the server owns time and scoring.
 *
 * Routes (wired by the app shell):
 *   #/live            → RC.live.joinView   (enter a code)
 *   #/live/123456     → RC.live.joinView   (player; the host is detected automatically)
 *   #/live/host/123456→ RC.live.hostView
 * Class page: RC.live.classPanel(hostElement, cls)
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.core || RC.live) {
		return;
	}
	var esc = RC.esc;
	var F = RC.fun || null;
	var reduced = false;
	try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ignore */ }

	/* ----------------------------------------------------------- strings */

	var TT = {
		'live': ['Live quiz', 'Live-Quiz', 'Quiz dal vivo'],
		'live.sub': ['Run a quiz on a class deck. Students join with a code on their phones.', 'Starte ein Quiz zu einem Klassen-Deck. Schüler treten per Code mit dem Handy bei.', 'Avvia un quiz su un mazzo della classe. Gli studenti entrano con un codice dal telefono.'],
		'start': ['Start live quiz', 'Live-Quiz starten', 'Avvia quiz dal vivo'],
		'deck': ['Deck', 'Deck', 'Mazzo'],
		'questions': ['Questions', 'Fragen', 'Domande'],
		'seconds': ['Seconds per question', 'Sekunden pro Frage', 'Secondi per domanda'],
		'anon': ['Anonymous nicknames', 'Anonyme Spitznamen', 'Soprannomi anonimi'],
		'nodecks': ['Assign a deck with at least 4 cards to this class first.', 'Weise dieser Klasse zuerst ein Deck mit mindestens 4 Karten zu.', 'Assegna prima a questa classe un mazzo con almeno 4 carte.'],
		'enter': ['Join a quiz', 'Quiz beitreten', 'Entra in un quiz'],
		'enter.sub': ['Enter the 6-digit code from the screen.', 'Gib den 6-stelligen Code vom Bildschirm ein.', 'Inserisci il codice di 6 cifre dallo schermo.'],
		'code': ['Game code', 'Spiel-Code', 'Codice partita'],
		'go': ['Go!', 'Los!', 'Via!'],
		'nick': ['Your nickname', 'Dein Spitzname', 'Il tuo soprannome'],
		'nick.anon': ['The teacher chose anonymous names – pick any nickname.', 'Die Lehrkraft hat anonyme Namen gewählt – wähle einen Spitznamen.', 'L’insegnante ha scelto nomi anonimi: scegli un soprannome.'],
		'join': ['Join', 'Beitreten', 'Entra'],
		'in': ['You are in, {n}!', 'Du bist dabei, {n}!', 'Ci sei, {n}!'],
		'waiting': ['Waiting for the teacher to start…', 'Warten, bis die Lehrkraft startet …', 'In attesa che l’insegnante avvii…'],
		'players': ['{n} players', '{n} Spieler', '{n} giocatori'],
		'join.at': ['Join at', 'Beitreten unter', 'Entra su'],
		'startgame': ['Start', 'Start', 'Avvia'],
		'cancel': ['Cancel quiz', 'Quiz abbrechen', 'Annulla quiz'],
		'q': ['Question {a}/{b}', 'Frage {a}/{b}', 'Domanda {a}/{b}'],
		'answered': ['{a}/{b} answered', '{a}/{b} geantwortet', '{a}/{b} hanno risposto'],
		'skip': ['Show answer', 'Antwort zeigen', 'Mostra risposta'],
		'next': ['Next question', 'Nächste Frage', 'Prossima domanda'],
		'podium': ['Podium', 'Siegerehrung', 'Podio'],
		'sent': ['Answer sent!', 'Antwort gesendet!', 'Risposta inviata!'],
		'sent.sub': ['Wait for the others…', 'Warte auf die anderen …', 'Aspetta gli altri…'],
		'right': ['Correct!', 'Richtig!', 'Giusto!'],
		'wrong': ['Not quite', 'Leider falsch', 'Sbagliato'],
		'late': ['Time ran out', 'Zeit abgelaufen', 'Tempo scaduto'],
		'rank': ['Rank {n}', 'Platz {n}', 'Posto {n}'],
		'score': ['{n} pts', '{n} Pkt.', '{n} pt'],
		'streak': ['{n} in a row', '{n} in Folge', '{n} di fila'],
		'finished': ['Quiz finished!', 'Quiz beendet!', 'Quiz finito!'],
		'you': ['You', 'Du', 'Tu'],
		'again': ['Back to class', 'Zurück zur Klasse', 'Torna alla classe'],
		'close': ['Close', 'Schließen', 'Chiudi'],
		'home': ['Home', 'Startseite', 'Home'],
		'ready': ['Get ready!', 'Mach dich bereit!', 'Preparati!'],
		'already': ['This quiz has already started.', 'Dieses Quiz hat schon begonnen.', 'Questo quiz è già iniziato.'],
		'err.not_found': ['No quiz with this code.', 'Kein Quiz mit diesem Code.', 'Nessun quiz con questo codice.'],
		'err.forbidden': ['This quiz is only for the class group.', 'Dieses Quiz ist nur für die Klassengruppe.', 'Questo quiz è solo per il gruppo della classe.'],
		'err.not_enough_cards': ['The deck needs at least 4 cards with different answers.', 'Das Deck braucht mindestens 4 Karten mit unterschiedlichen Antworten.', 'Il mazzo richiede almeno 4 carte con risposte diverse.'],
		'playalong': ['Play along', 'Selbst mitspielen', 'Gioca anche tu'],
		'hosthint': ['This screen is the board for the class (projector). Students answer on their own device – or open “Play along” in a second tab.', 'Dieser Bildschirm ist die Tafel für die Klasse (Beamer). Geantwortet wird am eigenen Gerät – oder „Selbst mitspielen“ in einem zweiten Tab öffnen.', 'Questa schermata è la lavagna per la classe (proiettore). Si risponde dal proprio dispositivo – oppure apri “Gioca anche tu” in una seconda scheda.'],
		'err.no_players': ['Wait until at least one student has joined.', 'Warte, bis mindestens ein Schüler beigetreten ist.', 'Aspetta che almeno uno studente sia entrato.'],
		'err.generic': ['Something went wrong.', 'Etwas ist schiefgelaufen.', 'Qualcosa è andato storto.'],
		'xp': ['+{n} XP', '+{n} XP', '+{n} XP'],
		'copy': ['Copy link', 'Link kopieren', 'Copia link'],
		'copied': ['Link copied', 'Link kopiert', 'Link copiato']
	};
	function li() { var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'de'; return l === 'en' ? 0 : l === 'it' ? 2 : 1; }
	function lt(k, vars) {
		var row = TT[k];
		var s = row ? (row[li()] || row[0]) : k;
		if (vars) { Object.keys(vars).forEach(function (x) { s = s.split('{' + x + '}').join(String(vars[x])); }); }
		return s;
	}
	function errText(e) {
		var c = e && (e.code || (e.data && e.data.error));
		return TT['err.' + c] ? lt('err.' + c) : lt('err.generic');
	}
	function sfx(n) { if (F && F.sound) { F.sound(n); } }
	function fmt(n) { return RC.fmt && RC.fmt.number ? RC.fmt.number(n) : String(n); }
	var SYM = ['▲', '◆', '●', '■'];

	/* ------------------------------------------------------------ helpers */

	function mascot(mood, size) { return F && F.mascot ? F.mascot(mood, size) : ''; }
	function link(code) { return window.location.origin + window.location.pathname + '#/live/' + code; }
	function mountQr(el, url) {
		if (!el || !RC.qr) { return; }
		try {
			if (typeof RC.qr.mount === 'function') { RC.qr.mount(el, url); return; }
			if (typeof RC.qr.card === 'function') {
				var r = RC.qr.card(url);
				if (typeof r === 'string') { el.innerHTML = r; } else if (r && r.nodeType) { el.appendChild(r); }
			}
		} catch (e) { /* QR is optional */ }
	}
	function setMain(m) { m.removeAttribute('aria-busy'); }

	/** Rows that slide to their new position when the ranking changes. */
	function board(el, rows, opts) {
		opts = opts || {};
		var H = opts.rowH || 54;
		var map = el._map || (el._map = {});
		el.classList.add('rc-lv-board');
		el.style.height = (rows.length * H) + 'px';
		var seen = {};
		rows.forEach(function (r, i) {
			var key = r.nick + (r.you ? '*' : '');
			seen[key] = true;
			var node = map[key];
			if (!node) {
				node = document.createElement('div');
				node.className = 'rc-lv-row is-new';
				node.style.height = (H - 8) + 'px';
				node.innerHTML = '<span class="rc-lv-row__rank"></span><span class="rc-lv-row__nick"></span><span class="rc-lv-row__streak"></span><span class="rc-lv-row__score"></span>';
				node.style.transform = 'translateY(' + (i * H + 24) + 'px)';
				el.appendChild(node);
				map[key] = node;
				void node.offsetWidth;
			}
			node.classList.toggle('is-you', !!r.you);
			node.querySelector('.rc-lv-row__rank').textContent = r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : String(r.rank);
			node.querySelector('.rc-lv-row__nick').textContent = r.nick + (r.you ? ' · ' + lt('you') : '');
			node.querySelector('.rc-lv-row__streak').textContent = r.streak >= 2 ? '🔥' + r.streak : '';
			node.querySelector('.rc-lv-row__score').textContent = fmt(r.score);
			node.style.transform = 'translateY(' + (i * H) + 'px)';
			node.style.opacity = '1';
		});
		Object.keys(map).forEach(function (k) {
			if (!seen[k]) { map[k].remove(); delete map[k]; }
		});
	}

	function podiumHtml(rows) {
		var order = [1, 0, 2];
		return '<div class="rc-lv-podium">' + order.map(function (i) {
			var r = rows[i];
			if (!r) { return '<div class="rc-lv-pod rc-lv-pod--empty"></div>'; }
			return '<div class="rc-lv-pod rc-lv-pod--' + (i + 1) + '" style="animation-delay:' + (0.3 + (2 - i) * 0.35) + 's"><span class="rc-lv-pod__medal">' + ['🥇', '🥈', '🥉'][i] + '</span>' +
				'<strong class="rc-lv-pod__nick">' + esc(r.nick) + '</strong><span class="rc-lv-pod__score">' + esc(fmt(r.score)) + '</span><span class="rc-lv-pod__block"></span></div>';
		}).join('') + '</div>';
	}

	/* ------------------------------------------------------------ session */

	function run(main, code, forceHost, play) {
		var qs = play ? '?play=1' : '';
		setMain(main);
		var S = { code: code, d: null, key: '', recvAt: 0, poll: null, tick: null, phase: '', stopped: false, host: false, rendered: null, xpDone: false };
		var root = document.createElement('div');
		root.className = 'rc-live';
		main.innerHTML = '';
		main.appendChild(root);
		root.innerHTML = '<div class="rc-lv-center">' + mascot('think', 110) + '</div>';

		function stop() {
			S.stopped = true;
			if (S.poll) { window.clearTimeout(S.poll); }
			if (S.tick) { window.clearInterval(S.tick); }
			window.removeEventListener('hashchange', stop);
		}
		window.addEventListener('hashchange', stop);

		function fail(e) {
			stop();
			root.innerHTML = '<div class="rc-lv-center rc-lv-error">' + mascot('sad', 110) + '<h2>' + esc(errText(e)) + '</h2><a class="rc-btn rc-btn--primary" href="#/live">' + esc(lt('enter')) + '</a></div>';
		}

		function schedule(ms) {
			if (S.stopped) { return; }
			S.poll = window.setTimeout(doPoll, ms);
		}
		function doPoll() {
			if (S.stopped) { return; }
			if (!root.isConnected) { stop(); return; }
			RC.api.get('/api/live/' + S.code + qs, { silent: true }).then(function (d) {
				if (S.stopped) { return; }
				if (forceHost && !d.isHost) { window.location.hash = '#/live/' + S.code; return; }
				handle(d);
				schedule(d.state === 'question' || d.state === 'reveal' ? 1000 : 1500);
			}).catch(function (e) {
				if (e && (e.status === 404 || e.status === 403)) { fail(e); } else { schedule(2500); }
			});
		}

		function phaseOf(d) {
			if (d.state !== 'question') { return d.state; }
			return remaining(d, 'countdownMs') > 0 ? 'countdown' : 'question';
		}
		function remaining(d, key) { return Math.max(0, (d[key] || 0) - (Date.now() - S.recvAt)); }

		function handle(d) {
			S.d = d; S.recvAt = Date.now(); S.host = !!d.isHost;
			var ph = phaseOf(d);
			var joined = d.isHost || (d.me && d.me.joined);
			var key = [ph, d.qIndex, joined ? 1 : 0].join(':');
			if (key !== S.key) {
				S.key = key; S.phase = ph;
				render(d, ph);
			} else {
				update(d, ph);
			}
		}

		/* ---- tick: smooth bar + countdown ---- */
		S.tick = window.setInterval(function () {
			var d = S.d;
			if (!d || S.stopped) { return; }
			if (!root.isConnected) { stop(); return; }
			if (d.state === 'question') {
				var ph = phaseOf(d);
				if (ph !== S.phase) { S.key = ph + ':' + d.qIndex + ':' + (S.host || (d.me && d.me.joined) ? 1 : 0); S.phase = ph; render(d, ph); return; }
				if (ph === 'countdown') {
					var n = Math.ceil(remaining(d, 'countdownMs') / 1000);
					var el = root.querySelector('[data-cd]');
					if (el && el.textContent !== String(n)) { el.textContent = String(n); el.classList.remove('is-pop'); void el.offsetWidth; el.classList.add('is-pop'); sfx('tick'); }
				} else {
					var left = remaining(d, 'timeLeftMs');
					var total = d.seconds * 1000;
					var bar = root.querySelector('[data-bar]');
					if (bar) {
						bar.style.width = Math.max(0, left / total * 100) + '%';
						bar.classList.toggle('is-low', left < 5000);
					}
					var t = root.querySelector('[data-time]');
					if (t) { var s = Math.ceil(left / 1000); if (t.textContent !== String(s)) { t.textContent = String(s); if (s <= 5 && s > 0) { sfx('tick'); } } }
				}
			}
		}, 100);

		/* ---- rendering ---- */

		function top(d, extra) {
			return '<div class="rc-lv-top"><span class="rc-lv-chip">🎮 ' + esc(d.code) + '</span>' +
				(d.state === 'question' || d.state === 'reveal' ? '<span class="rc-lv-chip">' + esc(lt('q', { a: d.qIndex + 1, b: d.total })) + '</span>' : '') +
				(extra || '') + '</div>';
		}

		function render(d, ph) {
			root.dataset.phase = ph;
			if (d.isHost) { renderHost(d, ph); } else { renderPlayer(d, ph); }
		}

		function optionsHtml(d, mode) {
			return '<div class="rc-lv-opts">' + d.question.options.map(function (o, i) {
				return '<button type="button" class="rc-lv-opt rc-lv-opt--' + i + '" data-i="' + i + '"' + (mode === 'host' || mode === 'locked' ? ' disabled' : '') + '><span class="rc-lv-opt__sym" aria-hidden="true">' + SYM[i] + '</span><span class="rc-lv-opt__txt">' + esc(o) + '</span></button>';
			}).join('') + '</div>';
		}

		function countdownHtml(d) {
			return top(d) + '<div class="rc-lv-center"><p class="rc-lv-ready">' + esc(lt('ready')) + '</p><div class="rc-lv-count" data-cd>' + Math.ceil(remaining(d, 'countdownMs') / 1000) + '</div></div>';
		}

		/* ---- player ---- */

		function renderPlayer(d, ph) {
			var me = d.me || { joined: false };
			if (!me.joined) {
				if (d.state === 'finished') {
					root.innerHTML = '<div class="rc-lv-center rc-lv-error">' + mascot('sad', 110) + '<h2>' + esc(lt('already')) + '</h2><a class="rc-btn rc-btn--primary" href="#/">' + esc(lt('home')) + '</a></div>';
					return;
				}
				root.innerHTML = top(d) + '<div class="rc-lv-center"><div class="rc-lv-card">' + mascot('happy', 100) + '<h2>' + esc(lt('nick')) + '</h2>' +
					(d.anonymous ? '<p class="rc-muted">' + esc(lt('nick.anon')) + '</p>' : '') +
					'<form id="rc-lv-join"><input class="rc-input rc-lv-input" name="nick" maxlength="20" autocomplete="off" placeholder="' + esc(lt('nick')) + '"><button class="rc-btn rc-btn--primary rc-btn--lg" type="submit">' + esc(lt('join')) + '</button></form></div></div>';
				var f = root.querySelector('#rc-lv-join');
				f.addEventListener('submit', function (ev) {
					ev.preventDefault();
					f.querySelector('button').disabled = true;
					RC.api.post('/api/live/' + S.code + '/join' + qs, { nick: f.elements.nick.value }, { silent: true }).then(function (nd) { sfx('pop'); handle(nd); }).catch(function (e) { f.querySelector('button').disabled = false; RC.toast(errText(e), 'error'); });
				});
				return;
			}
			if (ph === 'lobby') {
				root.innerHTML = top(d) + '<div class="rc-lv-center">' + mascot('cheer', 130) + '<h2 class="rc-lv-big">' + esc(lt('in', { n: me.nick })) + '</h2><p class="rc-muted">' + esc(lt('waiting')) + '</p>' +
					'<p class="rc-lv-count-line" data-players>' + esc(lt('players', { n: d.players })) + '</p><div class="rc-lv-cloud" data-cloud></div></div>';
				cloud(d);
				return;
			}
			if (ph === 'countdown') { root.innerHTML = countdownHtml(d); sfx('tick'); return; }
			if (ph === 'question') {
				var locked = me.answered;
				root.innerHTML = top(d, '<span class="rc-lv-chip rc-lv-chip--time">⏱ <b data-time>' + Math.ceil(remaining(d, 'timeLeftMs') / 1000) + '</b></span>') +
					'<div class="rc-lv-bar"><i data-bar></i></div><div class="rc-lv-q"><p>' + esc(d.question.text) + '</p></div>' +
					optionsHtml(d, locked ? 'locked' : 'play') + '<p class="rc-lv-sent" data-sent' + (locked ? '' : ' hidden') + '>✅ ' + esc(lt('sent')) + ' <span>' + esc(lt('sent.sub')) + '</span></p>';
				if (locked && typeof me.choice === 'number') { var c = root.querySelector('[data-i="' + me.choice + '"]'); if (c) { c.classList.add('is-chosen'); } }
				if (!locked) {
					Array.prototype.forEach.call(root.querySelectorAll('.rc-lv-opt'), function (b) {
						b.addEventListener('click', function () {
							var i = Number(b.getAttribute('data-i'));
							Array.prototype.forEach.call(root.querySelectorAll('.rc-lv-opt'), function (x) { x.disabled = true; });
							b.classList.add('is-chosen'); sfx('pop'); if (F && F.haptic) { F.haptic(15); }
							RC.api.post('/api/live/' + S.code + '/answer' + qs, { choice: i }, { silent: true }).then(function () {
								var s = root.querySelector('[data-sent]'); if (s) { s.hidden = false; }
							}).catch(function (e) {
								if (e && e.code === 'already_answered') { var s2 = root.querySelector('[data-sent]'); if (s2) { s2.hidden = false; } return; }
								Array.prototype.forEach.call(root.querySelectorAll('.rc-lv-opt'), function (x) { x.disabled = false; });
								b.classList.remove('is-chosen'); RC.toast(errText(e), 'error');
							});
						});
					});
				}
				return;
			}
			if (ph === 'reveal') {
				var ok = me.answered && me.correct;
				var title = !me.answered ? lt('late') : ok ? lt('right') : lt('wrong');
				root.innerHTML = top(d) + '<div class="rc-lv-center rc-lv-result rc-lv-result--' + (ok ? 'ok' : 'bad') + '">' +
					'<div class="rc-lv-result__ico">' + (ok ? '✅' : me.answered ? '❌' : '⏱️') + '</div><h2 class="rc-lv-big">' + esc(title) + '</h2>' +
					(ok ? '<p class="rc-lv-points">+' + fmt(me.points) + '</p>' : '') +
					(me.streak >= 2 ? '<p class="rc-lv-streak">🔥 ' + esc(lt('streak', { n: me.streak })) + '</p>' : '') +
					'<p class="rc-lv-rankline">' + esc(lt('rank', { n: me.rank })) + ' · ' + esc(lt('score', { n: fmt(me.score) })) + '</p></div>' +
					'<div class="rc-lv-q rc-lv-q--small"><p>' + esc(d.question.text) + '</p></div>' + revealOptions(d, me.choice) +
					'<div class="rc-lv-boardwrap"><div data-board></div></div>';
				board(root.querySelector('[data-board]'), d.leaderboard.slice(0, 5));
				if (ok) { sfx(me.streak >= 3 ? 'combo' : 'good'); if (F && F.confetti && !reduced) { F.confetti({ count: 40, power: 7, y: window.innerHeight * 0.25 }); } } else { sfx('again'); }
				return;
			}
			if (ph === 'finished') { renderFinished(d); }
		}

		function revealOptions(d, chosen, counts) {
			var c = d.question.correct;
			return '<div class="rc-lv-opts rc-lv-opts--reveal">' + d.question.options.map(function (o, i) {
				var cls = i === c ? ' is-right' : (i === chosen ? ' is-bad' : ' is-dim');
				var n = counts ? counts[i] : null;
				return '<div class="rc-lv-opt rc-lv-opt--' + i + cls + '"><span class="rc-lv-opt__sym" aria-hidden="true">' + SYM[i] + '</span><span class="rc-lv-opt__txt">' + esc(o) + '</span>' +
					(n !== null ? '<span class="rc-lv-opt__n">' + n + '</span>' : (i === c ? '<span class="rc-lv-opt__n">✓</span>' : '')) + '</div>';
			}).join('') + '</div>';
		}

		function cloud(d) {
			var el = root.querySelector('[data-cloud]');
			if (!el) { return; }
			var have = el._have || (el._have = {});
			(d.nicks || []).forEach(function (n) {
				if (have[n]) { return; }
				have[n] = 1;
				var c = document.createElement('span');
				c.className = 'rc-lv-pill';
				c.textContent = n;
				el.appendChild(c);
				if (el.children.length > 1) { sfx('pop'); }
			});
			var cnt = root.querySelector('[data-players]');
			if (cnt) { cnt.textContent = lt('players', { n: d.players }); }
		}

		function renderFinished(d) {
			var rows = d.leaderboard;
			var me = d.me;
			var mine = me && me.joined ? me : null;
			var xp = 0;
			if (mine && !S.xpDone) {
				S.xpDone = true;
				var key = 'rc.live.xp.' + d.code;
				var already = false;
				try { already = !!window.sessionStorage.getItem(key); window.sessionStorage.setItem(key, '1'); } catch (e) { /* ignore */ }
				xp = 20 + Math.min(80, Math.round(mine.score / 100)) + (mine.rank === 1 ? 30 : mine.rank === 2 ? 20 : mine.rank === 3 ? 10 : 0);
				if (!already && F && F.gameDone) { try { F.gameDone('live', xp, { win: mine.rank <= 3, score: mine.score }); } catch (e) { /* ignore */ } } else if (already) { xp = 0; }
			}
			root.innerHTML = top(d) + '<div class="rc-lv-finish">' + mascot(mine && mine.rank <= 3 || d.isHost ? 'cheer' : 'happy', 120) + '<h1 class="rc-lv-big">' + esc(lt('finished')) + '</h1>' + podiumHtml(rows) +
				(mine ? '<p class="rc-lv-rankline">' + esc(lt('rank', { n: mine.rank })) + ' · ' + esc(lt('score', { n: fmt(mine.score) })) + (xp ? ' · <b class="rc-lv-xp">' + esc(lt('xp', { n: xp })) + '</b>' : '') + '</p>' : '') +
				'<div class="rc-lv-boardwrap"><div data-board></div></div>' +
				'<div class="rc-lv-actions">' + (d.isHost ? '<a class="rc-btn rc-btn--primary rc-btn--lg" href="' + (d.classId ? '#/classes/' + d.classId : '#/classes') + '">' + esc(lt('again')) + '</a>' : '<a class="rc-btn rc-btn--primary rc-btn--lg" href="#/">' + esc(lt('home')) + '</a>') + '</div></div>';
			board(root.querySelector('[data-board]'), rows);
			sfx('win');
			if (F && F.confetti) { window.setTimeout(function () { F.confetti({ count: 200, power: 14 }); }, 900); }
		}

		/* ---- host ---- */

		function renderHost(d, ph) {
			if (ph === 'lobby') {
				var url = link(d.code);
				root.innerHTML = top(d) + '<div class="rc-lv-hostlobby"><div class="rc-lv-join"><p class="rc-lv-join__lbl">' + esc(lt('join.at')) + ' <b>' + esc(window.location.host + window.location.pathname.replace(/\/$/, '')) + '</b> → ' + esc(lt('enter')) + '</p>' +
					'<div class="rc-lv-bigcode" aria-label="' + esc(lt('code')) + '">' + esc(d.code.slice(0, 3)) + ' ' + esc(d.code.slice(3)) + '</div>' +
					'<div class="rc-lv-qr" data-qr></div><button type="button" class="rc-btn" data-copy>🔗 ' + esc(lt('copy')) + '</button></div>' +
					'<div class="rc-lv-lobbyside"><p class="rc-lv-count-line" data-players>' + esc(lt('players', { n: d.players })) + '</p><div class="rc-lv-cloud" data-cloud></div>' +
					'<div class="rc-lv-actions"><button type="button" class="rc-btn rc-btn--primary rc-btn--lg rc-btn--glow" data-start>🚀 ' + esc(lt('startgame')) + '</button><a class="rc-btn rc-btn--fun" target="_blank" rel="noopener" href="' + esc(window.location.pathname + '#/live/' + d.code + '?play=1') + '">🙋 ' + esc(lt('playalong')) + '</a><button type="button" class="rc-btn" data-end>' + esc(lt('cancel')) + '</button></div>' +
					'<p class="rc-muted rc-lv-hosthint">' + esc(lt('hosthint')) + '</p></div></div>';
				mountQr(root.querySelector('[data-qr]'), url);
				cloud(d);
				root.querySelector('[data-copy]').addEventListener('click', function () {
					try { navigator.clipboard.writeText(url).then(function () { RC.toast(lt('copied'), 'success'); }); } catch (e) { window.prompt(lt('copy'), url); }
				});
				root.querySelector('[data-start]').addEventListener('click', function () { advance(); });
				root.querySelector('[data-end]').addEventListener('click', function () { RC.api.post('/api/live/' + S.code + '/end', {}, { silent: true }).then(function () { window.location.hash = d.classId ? '#/classes/' + d.classId : '#/classes'; }); });
				return;
			}
			if (ph === 'countdown') { root.innerHTML = countdownHtml(d); sfx('tick'); return; }
			if (ph === 'question') {
				root.innerHTML = top(d, '<span class="rc-lv-chip rc-lv-chip--time">⏱ <b data-time>' + Math.ceil(remaining(d, 'timeLeftMs') / 1000) + '</b></span>') +
					'<div class="rc-lv-bar"><i data-bar></i></div><div class="rc-lv-q rc-lv-q--host"><p>' + esc(d.question.text) + '</p></div>' + optionsHtml(d, 'host') +
					'<p class="rc-muted rc-lv-hosthint">🖥️ ' + esc(lt('hosthint')) + ' <a target="_blank" rel="noopener" href="' + esc(window.location.pathname + '#/live/' + d.code + '?play=1') + '">🙋 ' + esc(lt('playalong')) + '</a></p>' +
					'<div class="rc-lv-hostfoot"><span class="rc-lv-chip" data-answered>' + esc(lt('answered', { a: d.answered || 0, b: d.players })) + '</span><button type="button" class="rc-btn" data-skip>' + esc(lt('skip')) + '</button></div>';
				root.querySelector('[data-skip]').addEventListener('click', function () { advance(); });
				return;
			}
			if (ph === 'reveal') {
				var last = d.lastQuestion;
				root.innerHTML = top(d) + '<div class="rc-lv-q rc-lv-q--host"><p>' + esc(d.question.text) + '</p></div>' + hostBars(d) +
					'<div class="rc-lv-boardwrap"><div data-board></div></div><div class="rc-lv-actions"><button type="button" class="rc-btn rc-btn--primary rc-btn--lg" data-next>' + (last ? '🏆 ' + esc(lt('podium')) : '▶ ' + esc(lt('next'))) + '</button></div>';
				board(root.querySelector('[data-board]'), d.leaderboard.slice(0, 5));
				root.querySelector('[data-next]').addEventListener('click', function () { advance(); });
				sfx('good');
				return;
			}
			if (ph === 'finished') { renderFinished(d); }
		}

		function hostBars(d) {
			var counts = d.stats.counts;
			var max = Math.max(1, Math.max.apply(null, counts));
			var c = d.question.correct;
			return '<div class="rc-lv-bars">' + d.question.options.map(function (o, i) {
				return '<div class="rc-lv-barcol rc-lv-opt--' + i + (i === c ? ' is-right' : ' is-dim') + '"><span class="rc-lv-barcol__n">' + counts[i] + '</span><span class="rc-lv-barcol__bar" style="height:' + Math.round(counts[i] / max * 100) + '%"></span>' +
					'<span class="rc-lv-barcol__lbl"><b>' + SYM[i] + '</b> ' + esc(o) + (i === c ? ' ✓' : '') + '</span></div>';
			}).join('') + '</div>';
		}

		function advance() {
			RC.api.post('/api/live/' + S.code + '/next', {}, { silent: true }).then(function (nd) { handle(nd); }).catch(function (e) { RC.toast(errText(e), 'error'); });
		}

		/* ---- in-place updates ---- */

		function update(d, ph) {
			if (ph === 'lobby') { cloud(d); }
			if (ph === 'question' && d.isHost) {
				var a = root.querySelector('[data-answered]');
				if (a) { a.textContent = lt('answered', { a: d.answered || 0, b: d.players }); }
			}
			if (ph === 'reveal' || ph === 'finished') {
				var b = root.querySelector('[data-board]');
				if (b) { board(b, ph === 'finished' ? d.leaderboard : d.leaderboard.slice(0, 5)); }
			}
		}

		doPoll();
		return S;
	}

	/* -------------------------------------------------------------- views */

	function joinView(main, route, params) {
		var code = params && params[1] && /^\d{6}$/.test(params[1]) ? params[1] : '';
		if (code) { return run(main, code, false, !!(route && route.query && route.query.play)); }
		setMain(main);
		main.innerHTML = '<div class="rc-live"><div class="rc-lv-center"><div class="rc-lv-card">' + mascot('happy', 110) + '<h1 class="rc-lv-big">' + esc(lt('enter')) + '</h1><p class="rc-muted">' + esc(lt('enter.sub')) + '</p>' +
			'<form id="rc-lv-code"><input class="rc-input rc-lv-input rc-lv-input--code" name="code" inputmode="numeric" autocomplete="off" pattern="\\d{6}" maxlength="6" placeholder="000000" aria-label="' + esc(lt('code')) + '"><button class="rc-btn rc-btn--primary rc-btn--lg" type="submit">' + esc(lt('go')) + '</button></form></div></div></div>';
		var f = main.querySelector('#rc-lv-code');
		f.elements.code.focus();
		f.elements.code.addEventListener('input', function () { f.elements.code.value = f.elements.code.value.replace(/\D/g, '').slice(0, 6); });
		f.addEventListener('submit', function (ev) {
			ev.preventDefault();
			var c = f.elements.code.value;
			if (/^\d{6}$/.test(c)) { window.location.hash = '#/live/' + c; }
		});
		return null;
	}

	function hostView(main, route, params) {
		var code = params && params[1] && /^\d{6}$/.test(params[1]) ? params[1] : (params && params[2] && /^\d{6}$/.test(params[2]) ? params[2] : '');
		if (!code) { window.location.hash = '#/live'; return null; }
		return run(main, code, true);
	}

	/** "Live quiz" panel for the class page. cls: class object from /api/classes/{id} (needs deckList). */
	function classPanel(host, cls) {
		if (!host) { return; }
		var decks = (cls.deckList || []).filter(function (d) { return (d.cards || 0) >= 4; });
		var build = RC.liveBuilder ? '<a class="rc-btn rc-btn--fun rc-lv-build" href="#/live/new?class=' + cls.id + '">🧩 ' + esc(RC.liveBuilder.t('title')) + '</a>' : '';
		host.innerHTML = '<div class="rc-panel__head"><h2 class="rc-panel__title">🎮 ' + esc(lt('live')) + '</h2>' + build + '</div><p class="rc-muted">' + esc(lt('live.sub')) + '</p>' +
			(decks.length ? '<form class="rc-form rc-lv-launch" novalidate><div class="rc-form__grid">' +
				'<div class="rc-field"><label class="rc-field__label">' + esc(lt('deck')) + '</label><select class="rc-select" name="deckId">' + decks.map(function (d) { return '<option value="' + d.id + '">' + esc(d.title) + '</option>'; }).join('') + '</select></div>' +
				'<div class="rc-field"><label class="rc-field__label">' + esc(lt('questions')) + '</label><select class="rc-select" name="questions">' + [5, 10, 15, 20, 30].map(function (n) { return '<option' + (n === 10 ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></div>' +
				'<div class="rc-field"><label class="rc-field__label">' + esc(lt('seconds')) + '</label><select class="rc-select" name="seconds">' + [10, 15, 20, 30, 45, 60].map(function (n) { return '<option' + (n === 20 ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></div></div>' +
				'<label class="rc-check"><input type="checkbox" name="anonymous"><span>' + esc(lt('anon')) + '</span></label>' +
				'<div class="rc-form__actions"><button class="rc-btn rc-btn--primary rc-btn--lg" type="submit">🚀 ' + esc(lt('start')) + '</button></div><p class="rc-form__error" role="alert" hidden></p></form>' :
				'<p class="rc-note">' + esc(lt('nodecks')) + '</p>');
		var f = host.querySelector('form');
		if (!f) { return; }
		f.addEventListener('submit', function (ev) {
			ev.preventDefault();
			var btn = f.querySelector('button[type=submit]');
			btn.disabled = true;
			RC.api.post('/api/live', { deckId: Number(f.elements.deckId.value), classId: cls.id, questions: Number(f.elements.questions.value), seconds: Number(f.elements.seconds.value), anonymous: f.elements.anonymous.checked }, { silent: true }).then(function (r) {
				sfx('win');
				window.location.hash = '#/live/host/' + r.code;
			}).catch(function (e) {
				btn.disabled = false;
				var er = f.querySelector('.rc-form__error'); er.textContent = errText(e); er.hidden = false;
			});
		});
	}

	RC.live = { joinView: joinView, hostView: hostView, classPanel: classPanel, t: lt };
})();
