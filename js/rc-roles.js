/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — roles: what the current user may do (from /api/me), the admin page that
 * defines teachers and student permissions, and the teacher cockpit on the home screen.
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.core || RC.roles) {
		return;
	}
	var esc = RC.esc;

	var TT = {
		'admin': ['Administration', 'Verwaltung', 'Amministrazione'],
		'admin.sub': ['Decide who teaches and what students may do. Only Nextcloud admins see this page.', 'Festlegen, wer unterrichtet und was Schüler dürfen. Nur Nextcloud-Admins sehen diese Seite.', 'Decidi chi insegna e cosa possono fare gli studenti. Solo gli admin di Nextcloud vedono questa pagina.'],
		'mode': ['Who decides the role?', 'Wer legt die Rolle fest?', 'Chi decide il ruolo?'],
		'mode.managed': ['The admin (recommended for schools)', 'Der Admin (empfohlen für Schulen)', 'L’admin (consigliato per le scuole)'],
		'mode.open': ['Everyone chooses in their profile', 'Jede Person wählt im eigenen Profil', 'Ognuno sceglie nel proprio profilo'],
		'teachers': ['Teachers', 'Lehrkräfte', 'Insegnanti'],
		'teachers.groups': ['Teacher groups', 'Gruppen der Lehrkräfte', 'Gruppi degli insegnanti'],
		'teachers.groups.hint': ['Every member of a ticked group is a teacher.', 'Alle Mitglieder einer angehakten Gruppe sind Lehrkräfte.', 'Ogni membro di un gruppo selezionato è insegnante.'],
		'teachers.users': ['Individual teachers', 'Einzelne Lehrkräfte', 'Insegnanti singoli'],
		'teachers.search': ['Search a person…', 'Person suchen …', 'Cerca una persona…'],
		'teachers.admins': ['Nextcloud admins are teachers too', 'Nextcloud-Admins sind auch Lehrkräfte', 'Anche gli admin di Nextcloud sono insegnanti'],
		'teachers.now': ['Teachers right now', 'Aktuelle Lehrkräfte', 'Insegnanti attuali'],
		'teachers.none': ['No teacher defined yet.', 'Noch keine Lehrkraft festgelegt.', 'Nessun insegnante definito.'],
		'students': ['Students', 'Schülerinnen und Schüler', 'Studenti'],
		'students.groups': ['Student groups (for the overview)', 'Schülergruppen (für die Übersicht)', 'Gruppi di studenti (per la panoramica)'],
		'students.perms': ['What students may do', 'Was Schüler dürfen', 'Cosa possono fare gli studenti'],
		'p.createDecks': ['Create own decks and cards (incl. library templates)', 'Eigene Decks und Karten erstellen (auch Vorlagen aus der Bibliothek)', 'Creare mazzi e carte propri (anche modelli della biblioteca)'],
		'p.import': ['Import cards (CSV, Anki)', 'Karten importieren (CSV, Anki)', 'Importare carte (CSV, Anki)'],
		'p.share': ['Share decks with others', 'Decks mit anderen teilen', 'Condividere mazzi con altri'],
		'p.games': ['Mini-games', 'Minispiele', 'Minigiochi'],
		'p.liveHost': ['Start a live quiz themselves', 'Selbst ein Live-Quiz starten', 'Avviare un quiz dal vivo'],
		'p.printQuiz': ['Print quizzes', 'Quiz drucken', 'Stampare quiz'],
		'teachers.always': ['Teachers can always do all of this, plus classes, study plans and class statistics.', 'Lehrkräfte dürfen all das immer – dazu Klassen, Lernpläne und Klassenstatistiken.', 'Gli insegnanti possono sempre tutto questo, più classi, piani di studio e statistiche di classe.'],
		'save': ['Save', 'Speichern', 'Salva'],
		'saved': ['Saved', 'Gespeichert', 'Salvato'],
		'members': ['{n} members', '{n} Mitglieder', '{n} membri'],
		'remove': ['Remove', 'Entfernen', 'Rimuovi'],
		'via': ['via {g}', 'über {g}', 'tramite {g}'],
		'only.teachers': ['For teachers only', 'Nur für Lehrkräfte', 'Solo per insegnanti'],
		'only.text': ['Your school has reserved this area for teachers. Ask the administrator if you need access.', 'Deine Schule hat diesen Bereich für Lehrkräfte reserviert. Frag die Verwaltung, wenn du Zugriff brauchst.', 'La tua scuola ha riservato quest’area agli insegnanti. Chiedi all’amministrazione se ti serve l’accesso.'],
		'only.off': ['Turned off by your school', 'Von deiner Schule ausgeschaltet', 'Disattivato dalla tua scuola'],
		'cockpit': ['Teacher cockpit', 'Lehrer-Cockpit', 'Cruscotto insegnante'],
		'cockpit.classes': ['Classes', 'Klassen', 'Classi'],
		'cockpit.students': ['Students', 'Schüler', 'Studenti'],
		'cockpit.active': ['Active this week', 'Aktiv diese Woche', 'Attivi questa settimana'],
		'cockpit.reviews': ['Reviews this week', 'Wiederholungen diese Woche', 'Ripassi questa settimana'],
		'cockpit.newclass': ['New class', 'Neue Klasse', 'Nuova classe'],
		'cockpit.newdeck': ['New deck', 'Neues Deck', 'Nuovo mazzo'],
		'cockpit.library': ['Library', 'Bibliothek', 'Biblioteca'],
		'cockpit.live': ['Live quiz', 'Live-Quiz', 'Quiz dal vivo'],
		'cockpit.goal': ['goal {p}%', 'Ziel {p} %', 'obiettivo {p}%'],
		'cockpit.empty': ['Create your first class to see statistics here.', 'Leg deine erste Klasse an, dann erscheinen hier die Statistiken.', 'Crea la tua prima classe per vedere qui le statistiche.'],
		'role.managed': ['Your role: {r} (set by the administrator)', 'Deine Rolle: {r} (von der Verwaltung festgelegt)', 'Il tuo ruolo: {r} (deciso dall’amministrazione)'],
		'role.teacher': ['Teacher', 'Lehrkraft', 'Insegnante'],
		'role.student': ['Student', 'Schüler:in', 'Studente']
	};
	function li() { var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'de'; return l === 'en' ? 0 : l === 'it' ? 2 : 1; }
	function rt(k, v) {
		var r = TT[k];
		var s = r ? (r[li()] || r[1]) : k;
		if (v) { Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(String(v[x])); }); }
		return s;
	}

	/* ----------------------------------------------------------------- state */

	var me = null;
	var pending = null;
	function load(force) {
		if (me && !force) { return Promise.resolve(me); }
		if (pending && !force) { return pending; }
		pending = RC.api.get('/api/me', { silent: true }).then(function (d) {
			me = d || null;
			apply();
			return me;
		}).catch(function () {
			me = { role: 'student', isAdmin: false, mode: 'managed', perms: {} };
			apply();
			return me;
		});
		return pending;
	}
	function can(p) { return !!(me && me.perms && me.perms[p]); }
	function isTeacher() { return !!(me && me.role === 'teacher'); }
	function isAdmin() { return !!(me && me.isAdmin); }

	/** Menus and buttons follow the role; the server enforces the same rules. */
	function apply() {
		if (!me) { return; }
		var html = document.documentElement;
		html.setAttribute('data-rc-role', me.role);
		['createDecks', 'import', 'share', 'games', 'liveHost', 'printQuiz', 'classes'].forEach(function (p) {
			html.setAttribute('data-rc-can-' + p.toLowerCase(), can(p) ? '1' : '0');
		});
		var hide = { classes: !can('classes'), library: !can('createDecks'), import: !can('import'), play: !can('games'), admin: !isAdmin() };
		Array.prototype.forEach.call(document.querySelectorAll('#rc-root [data-nav]'), function (a) {
			var key = a.getAttribute('data-nav');
			if (Object.prototype.hasOwnProperty.call(hide, key)) { a.hidden = hide[key]; }
		});
	}

	/** Route wrapper: show a friendly page instead of a view the user may not use. */
	function guard(perm, view) {
		return function (m, r, p, c) {
			return load().then(function () {
				var ok = perm === 'admin' ? isAdmin() : can(perm);
				if (ok) { return view(m, r, p, c); }
				m.removeAttribute('aria-busy');
				var off = perm === 'games' || perm === 'import' || perm === 'createDecks';
				m.innerHTML = '<div class="rc-bigempty">' + (RC.fun ? RC.fun.mascot('think', 120) : '') +
					'<h2>' + esc(off ? rt('only.off') : rt('only.teachers')) + '</h2><p>' + esc(rt('only.text')) + '</p>' +
					'<a class="rc-btn rc-btn--primary" href="#/">← Recall</a></div>';
				return null;
			});
		};
	}

	/* ------------------------------------------------------------- admin page */

	function viewAdmin(m) {
		m.removeAttribute('aria-busy');
		m.innerHTML = '<div class="rc-skeleton-hero"></div>';
		return RC.api.get('/api/admin/roles').then(function (d) { draw(m, d); }).catch(function (e) {
			m.innerHTML = '<p class="rc-note">' + esc((e && e.message) || 'Error') + '</p>';
		});
	}
	function draw(m, d) {
		var c = d.config;
		var users = (d.teachers || []).filter(function (t) { return t.via === 'user'; });
		var groups = d.groups || [];
		function groupList(name, chosen) {
			return '<div class="rc-grouplist">' + groups.map(function (g) {
				return '<label class="rc-groupitem"><input type="checkbox" name="' + name + '" value="' + esc(g.gid) + '"' + (chosen.indexOf(g.gid) >= 0 ? ' checked' : '') + '>' +
					'<span><b>' + esc(g.name) + '</b><small>' + esc(rt('members', { n: g.count })) + '</small></span></label>';
			}).join('') + '</div>';
		}
		m.innerHTML =
			'<div class="rc-page-head"><div class="rc-page-head__row"><div class="rc-page-head__text"><p class="rc-eyebrow">🛡️ Recall</p><h1 class="rc-h1">' + esc(rt('admin')) + '</h1><p class="rc-sub">' + esc(rt('admin.sub')) + '</p></div></div></div>' +
			'<form id="rc-adm" class="rc-adm">' +
			'<section class="rc-panel rc-panel--glass"><div class="rc-panel__head"><h2 class="rc-panel__title">⚖️ ' + esc(rt('mode')) + '</h2></div>' +
			'<label class="rc-check"><input type="radio" name="mode" value="managed"' + (c.mode !== 'open' ? ' checked' : '') + '><span>' + esc(rt('mode.managed')) + '</span></label>' +
			'<label class="rc-check"><input type="radio" name="mode" value="open"' + (c.mode === 'open' ? ' checked' : '') + '><span>' + esc(rt('mode.open')) + '</span></label></section>' +
			'<section class="rc-panel rc-panel--glass"><div class="rc-panel__head"><h2 class="rc-panel__title">🧑‍🏫 ' + esc(rt('teachers')) + '</h2></div>' +
			'<p class="rc-field__label">' + esc(rt('teachers.groups')) + '</p><p class="rc-field__hint">' + esc(rt('teachers.groups.hint')) + '</p>' + groupList('teacherGroups', c.teacherGroups) +
			'<p class="rc-field__label">' + esc(rt('teachers.users')) + '</p><div class="rc-chips" id="rc-tusers">' + users.map(function (u) { return chip(u.uid, u.name); }).join('') + '</div>' +
			'<div class="rc-usersearch"><input class="rc-input" id="rc-tsearch" placeholder="' + esc(rt('teachers.search')) + '" autocomplete="off"><div id="rc-tresults" class="rc-tresults"></div></div>' +
			'<label class="rc-check"><input type="checkbox" name="adminsAreTeachers"' + (c.adminsAreTeachers ? ' checked' : '') + '><span>' + esc(rt('teachers.admins')) + '</span></label>' +
			'<p class="rc-field__label">' + esc(rt('teachers.now')) + ' (' + (d.teachers || []).length + ')</p>' +
			((d.teachers || []).length ? '<div class="rc-chips">' + d.teachers.slice(0, 60).map(function (t) { return '<span class="rc-chipx">' + esc(t.name) + (t.via !== 'user' ? ' · ' + esc(rt('via', { g: t.via })) : '') + '</span>'; }).join('') + '</div>' : '<p class="rc-muted">' + esc(rt('teachers.none')) + '</p>') +
			'</section>' +
			'<section class="rc-panel rc-panel--glass"><div class="rc-panel__head"><h2 class="rc-panel__title">🎒 ' + esc(rt('students')) + '</h2></div>' +
			'<p class="rc-field__label">' + esc(rt('students.perms')) + '</p>' +
			['createDecks', 'import', 'share', 'games', 'liveHost', 'printQuiz'].map(function (p) {
				return '<label class="rc-switch"><input type="checkbox" name="perm" value="' + p + '"' + (c.student[p] ? ' checked' : '') + '><i></i><span>' + esc(rt('p.' + p)) + '</span></label>';
			}).join('') +
			'<p class="rc-note">' + esc(rt('teachers.always')) + '</p>' +
			'<p class="rc-field__label">' + esc(rt('students.groups')) + '</p>' + groupList('studentGroups', c.studentGroups) + '</section>' +
			'<div class="rc-form__actions"><button class="rc-btn rc-btn--primary rc-btn--lg" type="submit">' + esc(rt('save')) + '</button></div></form>';

		var form = m.querySelector('#rc-adm');
		var tusers = m.querySelector('#rc-tusers');
		function chip(uid, name) { return '<span class="rc-chipx rc-userchip" data-uid="' + esc(uid) + '">' + esc(name) + ' <button type="button" aria-label="' + esc(rt('remove')) + '">×</button></span>'; }
		tusers.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { b.parentNode.remove(); } });
		var search = m.querySelector('#rc-tsearch'), results = m.querySelector('#rc-tresults'), timer = null;
		search.addEventListener('input', function () {
			window.clearTimeout(timer);
			var q = search.value.trim();
			if (q.length < 2) { results.innerHTML = ''; return; }
			timer = window.setTimeout(function () {
				RC.api.get('/api/admin/users?q=' + encodeURIComponent(q), { silent: true }).then(function (r) {
					results.innerHTML = ((r && r.users) || []).map(function (u) { return '<button type="button" class="rc-sugg" data-uid="' + esc(u.uid) + '" data-name="' + esc(u.name) + '">+ ' + esc(u.name) + ' <small>(' + esc(u.uid) + ')</small></button>'; }).join('');
				});
			}, 200);
		});
		results.addEventListener('click', function (e) {
			var b = e.target.closest('[data-uid]');
			if (!b) { return; }
			if (!tusers.querySelector('[data-uid="' + b.getAttribute('data-uid') + '"]')) { tusers.insertAdjacentHTML('beforeend', chip(b.getAttribute('data-uid'), b.getAttribute('data-name'))); }
			search.value = ''; results.innerHTML = '';
		});
		form.addEventListener('submit', function (ev) {
			ev.preventDefault();
			var vals = function (n) { return Array.prototype.map.call(form.querySelectorAll('input[name="' + n + '"]:checked'), function (i) { return i.value; }); };
			var student = {};
			Array.prototype.forEach.call(form.querySelectorAll('input[name="perm"]'), function (i) { student[i.value] = i.checked; });
			var body = {
				mode: (form.querySelector('input[name="mode"]:checked') || {}).value || 'managed',
				adminsAreTeachers: form.elements.adminsAreTeachers.checked,
				teacherGroups: vals('teacherGroups'), studentGroups: vals('studentGroups'),
				teacherUsers: Array.prototype.map.call(tusers.querySelectorAll('[data-uid]'), function (x) { return x.getAttribute('data-uid'); }),
				student: student
			};
			RC.api.post('/api/admin/roles', body).then(function (res) {
				RC.toast(rt('saved'), 'success');
				if (RC.fun) { RC.fun.sound('good'); }
				load(true);
				draw(m, res);
			}).catch(function (e) { RC.toast((e && e.message) || 'Error', 'error'); });
		});
	}

	/* -------------------------------------------------------- teacher cockpit */

	function cockpit(main) {
		load().then(function () {
			if (!isTeacher() || !main.isConnected || main.querySelector('.rc-cockpit')) { return; }
			RC.api.get('/api/classes', { silent: true }).then(function (d) {
				var list = (d && d.classes) || [];
				return Promise.all(list.map(function (c) { return RC.api.get('/api/classes/' + c.id + '/board', { silent: true }).catch(function () { return null; }); })).then(function (boards) {
					if (!main.isConnected || main.querySelector('.rc-cockpit')) { return; }
					var students = 0, active = 0, reviews = 0;
					boards.forEach(function (b) { if (b) { students += b.members || 0; active += (b.totals || {}).active || 0; reviews += (b.totals || {}).reviews || 0; } });
					var box = document.createElement('section');
					box.className = 'rc-cockpit';
					box.innerHTML = '<div class="rc-cockpit__head"><h2 class="rc-h2">🧑‍🏫 ' + esc(rt('cockpit')) + '</h2><div class="rc-cockpit__actions">' +
						'<a class="rc-btn rc-btn--primary rc-btn--sm" href="#/classes/new">＋ ' + esc(rt('cockpit.newclass')) + '</a>' +
						'<a class="rc-btn rc-btn--sm" href="#/deck/new">＋ ' + esc(rt('cockpit.newdeck')) + '</a>' +
						'<a class="rc-btn rc-btn--sm" href="#/library">📚 ' + esc(rt('cockpit.library')) + '</a>' +
						'<a class="rc-btn rc-btn--sm" href="#/live/new">⚡ ' + esc(rt('cockpit.live')) + '</a></div></div>' +
						'<div class="rc-kpis">' + kpi('🏫', list.length, rt('cockpit.classes')) + kpi('👥', students, rt('cockpit.students')) + kpi('🔥', active + (students ? ' / ' + students : ''), rt('cockpit.active')) + kpi('📖', reviews, rt('cockpit.reviews')) + '</div>' +
						(list.length ? '<div class="rc-cockpit__classes">' + list.map(function (c, i) {
							var b = boards[i] || {};
							var pct = b.goal ? Math.min(100, Math.round(((b.totals || {}).reviews || 0) / b.goal * 100)) : 0;
							var sc = RC.school;
							return '<a class="rc-cockpit__class" href="#/classes/' + c.id + '" style="--cc:' + (sc ? sc.subjectColor(c.subject) : '#0d9488') + '">' +
								'<span class="rc-cockpit__ico">' + (sc && c.subject ? sc.subjectEmoji(c.subject) : '🏫') + '</span><span class="rc-cockpit__txt"><b>' + esc(c.name) + '</b>' +
								'<small>👥 ' + (b.members || c.members || 0) + ' · 🔥 ' + ((b.totals || {}).active || 0) + ' · ' + esc(rt('cockpit.goal', { p: pct })) + '</small>' +
								'<span class="rc-classcard__bar"><i style="width:' + pct + '%"></i></span></span></a>';
						}).join('') + '</div>' : '<p class="rc-muted">' + esc(rt('cockpit.empty')) + '</p>');
					var hero = main.querySelector('.rc-hero');
					if (hero) { hero.parentNode.insertBefore(box, hero); } else { main.insertBefore(box, main.firstChild); }
				});
			}).catch(function () { /* optional */ });
		});
	}
	function kpi(ico, v, label) { return '<div class="rc-kpi"><span>' + ico + '</span><b>' + esc(String(v)) + '</b><small>' + esc(label) + '</small></div>'; }

	/** Teacher statistics panel for a class (all students, accuracy, hardest cards). */
	function classStats(host, board) {
		if (!host || !board || !board.teacher) { return; }
		var rows = board.rows || [];
		var hard = board.hardCards || [];
		var L = li();
		var head = [['Student', 'Schüler:in', 'Studente'], ['XP (week)', 'XP (Woche)', 'XP (sett.)'], ['Reviews', 'Wiederholungen', 'Ripassi'], ['Accuracy', 'Trefferquote', 'Precisione']].map(function (x) { return x[L]; });
		var hardTitle = ['Hardest cards (14 days)', 'Schwierigste Karten (14 Tage)', 'Carte più difficili (14 giorni)'][L];
		var noData = ['No reviews in this class yet.', 'In dieser Klasse wurde noch nicht gelernt.', 'In questa classe non si è ancora studiato.'][L];
		var againTxt = ['{a}× “again” of {t} · {l} learners', '{a}× „Nochmal“ von {t} · {l} Lernende', '{a}× “di nuovo” su {t} · {l} studenti'][L];
		host.innerHTML = '<div class="rc-panel__head"><h2 class="rc-panel__title">📊 ' + esc(['Class statistics', 'Klassenstatistik', 'Statistiche di classe'][L]) + '</h2></div>' +
			(rows.length ? '<div class="rc-tablewrap"><table class="rc-stattable"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
				rows.map(function (r) {
					var acc = r.accuracy === null || r.accuracy === undefined ? '–' : Math.round(r.accuracy * 100) + ' %';
					var warn = r.reviews === 0 ? ' class="is-idle"' : (r.accuracy !== null && r.accuracy < 0.6 ? ' class="is-low"' : '');
					return '<tr' + warn + '><td>' + esc(r.name) + '</td><td>' + r.xp + '</td><td>' + r.reviews + '</td><td>' + acc + '</td></tr>';
				}).join('') + '</tbody></table></div>' : '<p class="rc-muted">' + esc(noData) + '</p>') +
			'<h3 class="rc-h3">🧩 ' + esc(hardTitle) + '</h3>' +
			(hard.length ? '<ol class="rc-hardlist">' + hard.map(function (h) {
				return '<li><a href="#/deck/' + h.deckId + '"><b>' + esc(h.front) + '</b><span>' + esc(h.back) + '</span><small>' + esc(againTxt.replace('{a}', h.again).replace('{t}', h.total).replace('{l}', h.learners)) + '</small></a></li>';
			}).join('') + '</ol>' : '<p class="rc-muted">' + esc(noData) + '</p>');
	}

	function roleNote() {
		if (!me || me.mode !== 'managed') { return ''; }
		return '<p class="rc-note">🛡️ ' + esc(rt('role.managed', { r: rt(me.role === 'teacher' ? 'role.teacher' : 'role.student') })) + '</p>';
	}

	RC.roles = { load: load, can: can, isTeacher: isTeacher, isAdmin: isAdmin, apply: apply, guard: guard, admin: viewAdmin, cockpit: cockpit, classStats: classStats, roleNote: roleNote, me: function () { return me; }, t: rt };
})();
