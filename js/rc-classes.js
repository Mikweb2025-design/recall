/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — teachers' tools: Klassen (classes with a study plan and settings), the template
 * library (Bibliothek) and the school profile section of the settings.
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.school || RC.classes) {
		return;
	}
	var SC = RC.school;
	var esc = RC.esc;
	var icon = RC.icon;

	/* ----------------------------------------------------------- strings */

	var TT = {
		'classes': ['Classes', 'Klassen', 'Classi'],
		'classes.sub': ['Plan topics, assign decks and set the pace for each class.', 'Themen planen, Decks zuweisen und das Tempo pro Klasse festlegen.', 'Pianifica argomenti, assegna mazzi e imposta il ritmo per ogni classe.'],
		'classes.new': ['New class', 'Neue Klasse', 'Nuova classe'],
		'classes.empty': ['No class yet', 'Noch keine Klasse', 'Ancora nessuna classe'],
		'classes.empty.text': ['Create a class for your students: pick school type, grade and subject, add a study plan and share decks with one click.', 'Lege eine Klasse an: Schulform, Klassenstufe und Fach wählen, Lernplan erstellen und Decks mit einem Klick teilen.', 'Crea una classe: scegli tipo di scuola, classe e materia, aggiungi un piano di studio e condividi i mazzi con un clic.'],
		'c.name': ['Class name', 'Name der Klasse', 'Nome della classe'],
		'c.name.ph': ['e.g. 7b Mathematics', 'z. B. 7b Mathematik', 'es. 7b Matematica'],
		'c.group': ['Student group (Nextcloud)', 'Schülergruppe (Nextcloud)', 'Gruppo di studenti (Nextcloud)'],
		'c.group.hint': ['Decks assigned to the class are shared with this group as learners.', 'Zugewiesene Decks werden mit dieser Gruppe zum Lernen geteilt.', 'I mazzi assegnati vengono condivisi con questo gruppo come studenti.'],
		'c.group.none': ['No group', 'Keine Gruppe', 'Nessun gruppo'],
		'c.exam': ['Next test / exam', 'Nächste Klassenarbeit / Prüfung', 'Prossimo compito / esame'],
		'c.pace': ['Pace & goals', 'Tempo & Ziele', 'Ritmo e obiettivi'],
		'c.daily': ['Cards per day (max)', 'Karten pro Tag (max.)', 'Carte al giorno (max)'],
		'c.new': ['New cards per day', 'Neue Karten pro Tag', 'Nuove carte al giorno'],
		'c.goal': ['Learning goal', 'Lernziel', 'Obiettivo'],
		'c.goal.steady': ['Steady learning', 'Stetig lernen', 'Studio costante'],
		'c.goal.exam': ['Exam prep (more cards)', 'Prüfungsvorbereitung (mehr Karten)', 'Preparazione esame (più carte)'],
		'c.goal.light': ['Light (few cards)', 'Leicht (wenige Karten)', 'Leggero (poche carte)'],
		'c.notes': ['Notes for the class', 'Notizen zur Klasse', 'Note sulla classe'],
		'c.save': ['Save class', 'Klasse speichern', 'Salva classe'],
		'c.saved': ['Class saved', 'Klasse gespeichert', 'Classe salvata'],
		'c.delete': ['Delete class', 'Klasse löschen', 'Elimina classe'],
		'c.delete.q': ['Delete this class? Decks stay, only the plan is removed.', 'Diese Klasse löschen? Die Decks bleiben, nur der Plan wird entfernt.', 'Eliminare questa classe? I mazzi restano, solo il piano viene rimosso.'],
		'c.plan': ['Study plan', 'Lernplan', 'Piano di studio'],
		'c.plan.empty': ['Add the topics your class will learn. Tick them off as you go.', 'Füge die Themen hinzu, die die Klasse lernt. Hake sie ab, sobald sie erledigt sind.', 'Aggiungi gli argomenti che la classe studierà. Spuntali man mano.'],
		'c.topic.add': ['Add topic', 'Thema hinzufügen', 'Aggiungi argomento'],
		'c.topic.ph': ['Topic, e.g. Quadratic functions', 'Thema, z. B. Quadratische Funktionen', 'Argomento, es. Funzioni quadratiche'],
		'c.topic.sugg': ['Curriculum suggestions', 'Lehrplan-Vorschläge', 'Suggerimenti dal curriculum'],
		'c.topic.deck': ['Create deck', 'Deck erstellen', 'Crea mazzo'],
		'c.topic.link': ['Link deck', 'Deck verknüpfen', 'Collega mazzo'],
		'c.topic.open': ['Open deck', 'Deck öffnen', 'Apri mazzo'],
		'c.topic.due': ['Due', 'Fällig', 'Scadenza'],
		'c.decks': ['Class decks', 'Decks der Klasse', 'Mazzi della classe'],
		'c.decks.empty': ['No deck assigned yet. Add one of yours or pick a template.', 'Noch kein Deck zugewiesen. Füge eins von dir hinzu oder wähle eine Vorlage.', 'Nessun mazzo assegnato. Aggiungine uno tuo o scegli un modello.'],
		'c.decks.add': ['Assign a deck', 'Deck zuweisen', 'Assegna un mazzo'],
		'c.decks.share': ['Share with the group', 'Mit der Gruppe teilen', 'Condividi con il gruppo'],
		'c.decks.fromTpl': ['From template', 'Aus Vorlage', 'Da modello'],
		'c.decks.remove': ['Remove', 'Entfernen', 'Rimuovi'],
		'c.decks.dash': ['Class dashboard', 'Klassenübersicht', 'Cruscotto classe'],
		'c.learners': ['{n} learners this week', '{n} Lernende diese Woche', '{n} studenti questa settimana'],
		'c.members': ['{n} students', '{n} Schüler', '{n} studenti'],
		'c.examIn': ['Test in {n} days', 'Arbeit in {n} Tagen', 'Compito tra {n} giorni'],
		'c.examToday': ['Test today!', 'Heute Arbeit!', 'Compito oggi!'],
		'c.examPast': ['Test was {n} days ago', 'Arbeit war vor {n} Tagen', 'Compito {n} giorni fa'],
		'c.topics.n': ['{a}/{b} topics', '{a}/{b} Themen', '{a}/{b} argomenti'],
		'c.assigned': ['Deck assigned', 'Deck zugewiesen', 'Mazzo assegnato'],
		'c.shared': ['and shared with the group', 'und mit der Gruppe geteilt', 'e condiviso con il gruppo'],
		'c.nodecks': ['You have no deck to assign yet.', 'Du hast noch kein Deck zum Zuweisen.', 'Non hai ancora mazzi da assegnare.'],
		'lib': ['Library', 'Bibliothek', 'Biblioteca'],
		'lib.sub': ['Ready-made decks for German schools and universities. Copy, adapt, teach.', 'Fertige Decks für deutsche Schulen und Hochschulen. Kopieren, anpassen, unterrichten.', 'Mazzi pronti per scuole e università tedesche. Copia, adatta, insegna.'],
		'lib.add': ['Add to my decks', 'Zu meinen Decks', 'Aggiungi ai miei mazzi'],
		'lib.added': ['Added: {t}', 'Hinzugefügt: {t}', 'Aggiunto: {t}'],
		'lib.cards': ['{n} cards', '{n} Karten', '{n} carte'],
		'lib.none': ['No template matches these filters.', 'Keine Vorlage passt zu diesen Filtern.', 'Nessun modello corrisponde ai filtri.'],
		'lib.forYou': ['For your class', 'Für deine Klasse', 'Per la tua classe'],
		'lib.all': ['Browse all templates', 'Alle Vorlagen ansehen', 'Tutti i modelli'],
		'lib.toClass': ['Adding to class: {n}', 'Wird zur Klasse hinzugefügt: {n}', 'Aggiunta alla classe: {n}'],
		'school': ['School', 'Schule', 'Scuola'],
		'school.hint': ['Tell Recall where you learn or teach. Suggestions and templates adapt to it.', 'Sag Recall, wo du lernst oder unterrichtest. Vorschläge und Vorlagen passen sich an.', 'Indica dove studi o insegni. Suggerimenti e modelli si adattano.'],
		'school.role': ['I am a …', 'Ich bin …', 'Sono …'],
		'school.role.student': ['Student', 'Schüler:in / Studierende:r', 'Studente'],
		'school.role.teacher': ['Teacher / lecturer', 'Lehrkraft / Dozent:in', 'Insegnante / docente'],
		'back': ['Back', 'Zurück', 'Indietro'],
		'open': ['Open', 'Öffnen', 'Apri'],
		'weeks': ['Done', 'Erledigt', 'Fatto']
	};
	function ct(k, vars) {
		var row = TT[k];
		var s = row ? (row[SC.li()] || row[1]) : k;
		if (vars) { Object.keys(vars).forEach(function (x) { s = s.split('{' + x + '}').join(String(vars[x])); }); }
		return s;
	}

	function main(m) { m.removeAttribute('aria-busy'); }
	function daysUntil(d) {
		if (!d) { return null; }
		var t = new Date(d + 'T00:00:00');
		var n = new Date(); n.setHours(0, 0, 0, 0);
		return Math.round((t - n) / 86400000);
	}
	function examChip(d) {
		var n = daysUntil(d);
		if (n === null) { return ''; }
		var cls = n < 0 ? '' : n <= 3 ? ' rc-chipx--hot' : n <= 14 ? ' rc-chipx--warn' : '';
		var txt = n === 0 ? ct('c.examToday') : n > 0 ? ct('c.examIn', { n: n }) : ct('c.examPast', { n: -n });
		return '<span class="rc-chipx' + cls + '">📝 ' + esc(txt) + '</span>';
	}
	function head(title, sub, back, actions, eyebrow) {
		return '<div class="rc-page-head"><div class="rc-page-head__text-wrap">' +
			(back ? '<a class="rc-back" href="' + back + '">' + icon('back', 18) + '<span>' + esc(ct('back')) + '</span></a>' : '') +
			'<div class="rc-page-head__row"><div class="rc-page-head__text">' +
			(eyebrow ? '<p class="rc-eyebrow">' + eyebrow + '</p>' : '') +
			'<h1 class="rc-h1">' + title + '</h1>' + (sub ? '<p class="rc-sub">' + esc(sub) + '</p>' : '') + '</div>' +
			(actions ? '<div class="rc-page-head__actions">' + actions + '</div>' : '') + '</div></div></div>';
	}
	function fail(m, err) { main(m); m.innerHTML = '<p class="rc-note">' + esc((err && err.message) || 'Error') + '</p>'; }
	function field(label, id, control, hint) {
		return '<div class="rc-field"><label class="rc-field__label" for="' + id + '">' + esc(label) + '</label>' + control + (hint ? '<p class="rc-field__hint">' + esc(hint) + '</p>' : '') + '</div>';
	}
	function meta(c) {
		var bits = [];
		if (c.subject) { bits.push(SC.subjectEmoji(c.subject) + ' ' + SC.subjectName(c.subject)); }
		if (c.schoolType) { bits.push(SC.typeName(c.schoolType)); }
		if (c.grade) { bits.push(SC.gradeLabel(c.grade)); }
		return bits.join(' · ');
	}

	/* ----------------------------------------------------- classes: list */

	function viewList(m) {
		m.innerHTML = '<div class="rc-skeleton-hero"></div>';
		return RC.api.get('/api/classes').then(function (d) {
			main(m);
			var list = (d && d.classes) || [];
			m.innerHTML = head(esc(ct('classes')), ct('classes.sub'), '', '<a class="rc-btn rc-btn--primary" href="#/classes/new">' + icon('plus', 18) + '<span>' + esc(ct('classes.new')) + '</span></a>', '🏫 Recall') +
				(list.length ? '<div class="rc-classgrid">' + list.map(function (c, i) {
					var pct = c.topics ? Math.round(c.topicsDone / c.topics * 100) : 0;
					var col = SC.subjectColor(c.subject);
					return '<a class="rc-classcard" href="#/classes/' + c.id + '" style="--cc:' + col + ';animation-delay:' + (i * 0.05) + 's">' +
						'<span class="rc-classcard__ico">' + (c.subject ? SC.subjectEmoji(c.subject) : '🏫') + '</span>' +
						'<strong class="rc-classcard__name">' + esc(c.name) + '</strong>' +
						'<span class="rc-classcard__meta">' + esc(meta(c)) + '</span>' +
						'<span class="rc-classcard__bar"><i style="width:' + pct + '%"></i></span>' +
						'<span class="rc-classcard__foot"><span>' + esc(ct('c.topics.n', { a: c.topicsDone, b: c.topics })) + '</span><span>📚 ' + c.decks + '</span>' + (c.members ? '<span>👥 ' + c.members + '</span>' : '') + '</span>' +
						(c.examAt ? examChip(c.examAt) : '') + '</a>';
				}).join('') + '</div>' :
				'<div class="rc-bigempty">' + RC.fun.mascot('think', 120) + '<h2>' + esc(ct('classes.empty')) + '</h2><p>' + esc(ct('classes.empty.text')) + '</p><a class="rc-btn rc-btn--primary rc-btn--lg" href="#/classes/new">' + esc(ct('classes.new')) + '</a></div>');
		}).catch(function (e) { fail(m, e); });
	}

	/* ------------------------------------------------- classes: form/page */

	function groupOptions(groups, cur) {
		var list = groups.slice();
		if (cur && list.indexOf(cur) < 0) { list.unshift(cur); }
		return '<option value="">' + esc(ct('c.group.none')) + '</option>' + list.map(function (g) { return '<option value="' + esc(g) + '"' + (g === cur ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('');
	}
	function loadGroups() {
		return RC.api.get('/api/share-targets?q=', { silent: true }).then(function (d) { return ((d && d.groups) || []).map(function (g) { return g.gid; }); }).catch(function () { return []; });
	}

	function viewClass(m, route, params) {
		var isNew = params[1] === 'new';
		var id = isNew ? 0 : Number(params[1]);
		m.innerHTML = '<div class="rc-skeleton-hero"></div>';
		var pData = isNew ? Promise.resolve({ name: '', schoolType: '', grade: '', subject: '', groupId: '', examAt: '', settings: { dailyLimit: 50, newPerDay: 10, goal: 'steady', notes: '' }, topics: [], deckList: [] }) : RC.api.get('/api/classes/' + id);
		return Promise.all([pData, loadGroups(), RC.api.get('/api/decks', { silent: true }).catch(function () { return []; })]).then(function (r) {
			var cls = r[0], groups = r[1], allDecks = r[2];
			allDecks = Array.isArray(allDecks) ? allDecks : (allDecks && allDecks.decks) || [];
			main(m);
			render(m, cls, groups, allDecks, isNew);
		}).catch(function (e) { fail(m, e); });
	}

	function render(m, cls, groups, allDecks, isNew) {
		var id = cls.id || 0;
		var casc = SC.cascade(cls, 'rc-cl');
		var subj = cls.subject;
		var title = isNew ? esc(ct('classes.new')) : (cls.subject ? SC.subjectEmoji(cls.subject) + ' ' : '') + esc(cls.name);
		var chips = isNew ? '' : '<div class="rc-chiprow">' + (meta(cls) ? '<span class="rc-chipx">' + esc(meta(cls)) + '</span>' : '') +
			(cls.groupId ? '<span class="rc-chipx">👥 ' + esc(cls.groupId) + (cls.members ? ' · ' + esc(ct('c.members', { n: cls.members })) : '') + '</span>' : '') + examChip(cls.examAt) + '</div>';
		var s = cls.settings || {};

		var settingsHtml = '<section class="rc-panel rc-panel--glass"><div class="rc-panel__head"><h2 class="rc-panel__title">' + esc(isNew ? ct('classes.new') : '⚙️ ' + ct('c.pace')) + '</h2></div>' +
			'<form class="rc-form" id="rc-cl-form" novalidate>' +
			field(ct('c.name'), 'rc-cl-name', '<input class="rc-input" id="rc-cl-name" name="name" maxlength="80" required value="' + esc(cls.name) + '" placeholder="' + esc(ct('c.name.ph')) + '">') +
			casc.html +
			'<div class="rc-form__grid">' +
			field(ct('c.group'), 'rc-cl-group', '<select class="rc-select" id="rc-cl-group" name="groupId">' + groupOptions(groups, cls.groupId) + '</select>', ct('c.group.hint')) +
			field(ct('c.exam'), 'rc-cl-exam', '<input class="rc-input" type="date" id="rc-cl-exam" name="examAt" value="' + esc(cls.examAt || '') + '">') +
			'</div>' +
			'<div class="rc-form__grid">' +
			field(ct('c.daily'), 'rc-cl-daily', '<input class="rc-input" type="number" id="rc-cl-daily" name="dailyLimit" min="5" max="300" step="5" value="' + (s.dailyLimit || 50) + '">') +
			field(ct('c.new'), 'rc-cl-new', '<input class="rc-input" type="number" id="rc-cl-new" name="newPerDay" min="0" max="100" value="' + (s.newPerDay === undefined ? 10 : s.newPerDay) + '">') +
			field(ct('c.goal'), 'rc-cl-goal', '<select class="rc-select" id="rc-cl-goal" name="goal">' + ['steady', 'exam', 'light'].map(function (g) { return '<option value="' + g + '"' + (s.goal === g ? ' selected' : '') + '>' + esc(ct('c.goal.' + g)) + '</option>'; }).join('') + '</select>') +
			'</div>' +
			field(ct('c.notes'), 'rc-cl-notes', '<textarea class="rc-textarea" id="rc-cl-notes" name="notes" rows="3" maxlength="500">' + esc(s.notes || '') + '</textarea>') +
			'<div class="rc-form__actions"><button type="submit" class="rc-btn rc-btn--primary">' + icon('check', 18) + '<span>' + esc(ct('c.save')) + '</span></button>' +
			(isNew ? '' : '<button type="button" class="rc-btn rc-btn--danger" data-act="del">' + icon('trash', 18) + '<span>' + esc(ct('c.delete')) + '</span></button>') + '</div>' +
			'<p class="rc-form__error" role="alert" hidden></p></form></section>';

		var planHtml = isNew ? '' : '<section class="rc-panel rc-panel--glass" id="rc-plan"></section><section class="rc-panel rc-panel--glass" id="rc-cdecks"></section>';
		m.innerHTML = head(title, isNew ? ct('classes.sub') : '', '#/classes', '', '🏫 ' + esc(ct('classes'))) + chips +
			(isNew ? settingsHtml : '<div class="rc-classlayout"><div class="rc-classlayout__main">' + planHtml + '</div><aside class="rc-classlayout__side">' + settingsHtml + '</aside></div>');

		var form = m.querySelector('#rc-cl-form');
		casc.bind(form, function () { /* keep suggestions in sync below */ });
		var errEl = form.querySelector('.rc-form__error');
		form.addEventListener('submit', function (ev) {
			ev.preventDefault();
			var f = form.elements;
			var name = f.name.value.trim();
			if (!name) { errEl.textContent = ct('c.name'); errEl.hidden = false; return; }
			var payload = {
				name: name, schoolType: f.schoolType.value, grade: f.grade.value, subject: f.subject ? f.subject.value : '', groupId: f.groupId.value, examAt: f.examAt.value,
				settings: { dailyLimit: Number(f.dailyLimit.value) || 50, newPerDay: Number(f.newPerDay.value) || 0, goal: f.goal.value, notes: f.notes.value }
			};
			if (isNew) { payload.topics = []; }
			var req = isNew ? RC.api.post('/api/classes', payload) : RC.api.put('/api/classes/' + id, payload);
			req.then(function (saved) {
				RC.toast(ct('c.saved'), 'success'); RC.fun.sound('good');
				if (isNew && saved && saved.id) { window.location.hash = '#/classes/' + saved.id; } else { RC.app.route(); }
			}).catch(function (e) { errEl.textContent = (e && e.message) || 'Error'; errEl.hidden = false; });
		});
		var del = form.querySelector('[data-act="del"]');
		if (del) {
			del.addEventListener('click', function () {
				RC.confirm({ title: ct('c.delete'), message: ct('c.delete.q'), confirmLabel: ct('c.delete'), danger: true }).then(function (ok) {
					if (ok) { RC.api.del('/api/classes/' + id).then(function () { window.location.hash = '#/classes'; }); }
				});
			});
		}
		if (!isNew) { renderPlan(m, cls); renderDecks(m, cls, allDecks); }
	}

	function saveTopics(cls) {
		return RC.api.put('/api/classes/' + cls.id, { topics: cls.topics }).then(function (r) { if (r && r.topics) { cls.topics = r.topics; } return r; });
	}

	function renderPlan(m, cls) {
		var host = m.querySelector('#rc-plan');
		if (!host) { return; }
		var sugg = SC.topicsFor(cls.schoolType, cls.grade, cls.subject);
		var have = {}; (cls.topics || []).forEach(function (t) { have[t.title] = 1; });
		var rest = sugg.filter(function (x) { return !have[x]; });
		var done = (cls.topics || []).filter(function (t) { return t.done; }).length;
		host.innerHTML = '<div class="rc-panel__head"><h2 class="rc-panel__title">🗺️ ' + esc(ct('c.plan')) + '</h2><span class="rc-count">' + esc(ct('c.topics.n', { a: done, b: (cls.topics || []).length })) + '</span></div>' +
			((cls.topics || []).length ? '<div class="rc-planbar"><i style="width:' + Math.round(done / cls.topics.length * 100) + '%"></i></div>' : '') +
			'<ol class="rc-topics">' + (cls.topics || []).map(function (t, i) {
				var deck = t.deckId ? (cls.deckList || []).filter(function (d) { return d.id === t.deckId; })[0] : null;
				var due = t.due ? daysUntil(t.due) : null;
				return '<li class="rc-topic' + (t.done ? ' is-done' : '') + '" data-i="' + i + '">' +
					'<label class="rc-topic__check"><input type="checkbox" data-act="done"' + (t.done ? ' checked' : '') + '><span></span></label>' +
					'<div class="rc-topic__body"><input class="rc-topic__title" data-act="title" value="' + esc(t.title) + '" maxlength="120" aria-label="' + esc(ct('c.topic.add')) + '">' +
					'<div class="rc-topic__row">' +
					'<input type="date" class="rc-input rc-input--sm" data-act="due" value="' + esc(t.due || '') + '" title="' + esc(ct('c.topic.due')) + '">' +
					(due !== null && !t.done ? '<span class="rc-chipx' + (due < 0 ? ' rc-chipx--hot' : due <= 3 ? ' rc-chipx--warn' : '') + '">' + esc(due < 0 ? '⚠️ ' + (-due) + ' d' : due === 0 ? '⏰' : due + ' d') + '</span>' : '') +
					(deck ? '<a class="rc-btn rc-btn--sm" href="#/deck/' + deck.id + '">📚 ' + esc(deck.title) + '</a>' :
						'<button type="button" class="rc-btn rc-btn--sm" data-act="mk">' + esc(ct('c.topic.deck')) + '</button>' + ((cls.deckList || []).length ? '<select class="rc-select rc-select--sm" data-act="link"><option value="">' + esc(ct('c.topic.link')) + '</option>' + cls.deckList.map(function (d) { return '<option value="' + d.id + '">' + esc(d.title) + '</option>'; }).join('') + '</select>' : '')) +
					'</div></div>' +
					'<div class="rc-topic__tools"><button type="button" class="rc-iconbtn" data-act="up" aria-label="↑">↑</button><button type="button" class="rc-iconbtn" data-act="down" aria-label="↓">↓</button><button type="button" class="rc-iconbtn" data-act="rm" aria-label="×">×</button></div></li>';
			}).join('') + '</ol>' +
			((cls.topics || []).length ? '' : '<p class="rc-muted">' + esc(ct('c.plan.empty')) + '</p>') +
			'<form class="rc-addtopic" id="rc-addtopic"><input class="rc-input" name="t" maxlength="120" placeholder="' + esc(ct('c.topic.ph')) + '" list="rc-tsugg"><datalist id="rc-tsugg">' + rest.map(function (x) { return '<option value="' + esc(x) + '"></option>'; }).join('') + '</datalist><button class="rc-btn rc-btn--primary" type="submit">' + icon('plus', 16) + '<span>' + esc(ct('c.topic.add')) + '</span></button></form>' +
			(rest.length ? '<p class="rc-field__label">' + esc(ct('c.topic.sugg')) + '</p><div class="rc-suggs">' + rest.slice(0, 14).map(function (x) { return '<button type="button" class="rc-sugg" data-sugg="' + esc(x) + '">+ ' + esc(x) + '</button>'; }).join('') + '</div>' : '');

		function persist(rerender) { return saveTopics(cls).then(function () { if (rerender) { RC.app.route(); } }).catch(function (e) { RC.toast((e && e.message) || 'Error', 'error'); }); }
		function addTopic(title) {
			title = String(title || '').trim(); if (!title) { return; }
			cls.topics.push({ id: '', title: title, subject: cls.subject || '', deckId: null, due: '', done: false, notes: '' });
			persist(true);
		}
		host.querySelector('#rc-addtopic').addEventListener('submit', function (ev) { ev.preventDefault(); addTopic(ev.target.elements.t.value); });
		Array.prototype.forEach.call(host.querySelectorAll('[data-sugg]'), function (b) { b.addEventListener('click', function () { RC.fun.sound('pop'); addTopic(b.getAttribute('data-sugg')); }); });
		Array.prototype.forEach.call(host.querySelectorAll('.rc-topic'), function (li) {
			var i = Number(li.getAttribute('data-i'));
			li.addEventListener('change', function (ev) {
				var a = ev.target.getAttribute('data-act');
				if (a === 'done') { cls.topics[i].done = ev.target.checked; if (ev.target.checked) { RC.fun.sound('good'); RC.fun.confetti({ count: 40, power: 7 }); } persist(true); }
				else if (a === 'due') { cls.topics[i].due = ev.target.value; persist(true); }
				else if (a === 'title') { cls.topics[i].title = ev.target.value.trim() || cls.topics[i].title; persist(false); }
				else if (a === 'link' && ev.target.value) { cls.topics[i].deckId = Number(ev.target.value); persist(true); }
			});
			li.addEventListener('click', function (ev) {
				var b = ev.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT' || b.tagName === 'SELECT') { return; }
				var a = b.getAttribute('data-act');
				if (a === 'rm') { cls.topics.splice(i, 1); persist(true); }
				else if (a === 'up' && i > 0) { var t = cls.topics[i]; cls.topics[i] = cls.topics[i - 1]; cls.topics[i - 1] = t; persist(true); }
				else if (a === 'down' && i < cls.topics.length - 1) { var t2 = cls.topics[i]; cls.topics[i] = cls.topics[i + 1]; cls.topics[i + 1] = t2; persist(true); }
				else if (a === 'mk') {
					var topic = cls.topics[i];
					RC.api.post('/api/decks', { title: topic.title, topic: topic.title, subject: cls.subject, schoolType: cls.schoolType, grade: cls.grade, lang: 'de', color: SC.subjectColor(cls.subject), dailyLimit: (cls.settings || {}).dailyLimit || 50 }).then(function (deck) {
						return RC.api.post('/api/classes/' + cls.id + '/assign', { deckId: deck.id, share: true }).then(function () { topic.deckId = deck.id; return saveTopics(cls); }).then(function () { window.location.hash = '#/deck/' + deck.id + '/edit'; });
					}).catch(function (e) { RC.toast((e && e.message) || 'Error', 'error'); });
				}
			});
		});
	}

	function renderDecks(m, cls, allDecks) {
		var host = m.querySelector('#rc-cdecks');
		if (!host) { return; }
		var inClass = {}; (cls.deckList || []).forEach(function (d) { inClass[d.id] = 1; });
		var mine = allDecks.filter(function (d) { return d.role === 'owner' && !inClass[d.id]; });
		host.innerHTML = '<div class="rc-panel__head"><h2 class="rc-panel__title">📚 ' + esc(ct('c.decks')) + '</h2><a class="rc-btn rc-btn--sm" href="#/library?class=' + cls.id + '">✨ ' + esc(ct('c.decks.fromTpl')) + '</a></div>' +
			((cls.deckList || []).length ? '<div class="rc-cdecklist">' + cls.deckList.map(function (d) {
				var due = d.today ? (d.today.due || 0) : 0;
				return '<div class="rc-cdeck" style="--cc:' + esc(d.color || '#0d9488') + '"><div class="rc-cdeck__main"><a class="rc-cdeck__title" href="#/deck/' + d.id + '">' + esc(d.title) + '</a>' +
					'<span class="rc-cdeck__meta">' + esc(ct('lib.cards', { n: d.cards })) + ' · ' + esc(ct('c.learners', { n: d.learners || 0 })) + ' · 🎯 ' + Math.round((d.mastery || 0) * 100) + '%</span></div>' +
					'<a class="rc-btn rc-btn--sm" href="#/deck/' + d.id + '/class">📊 ' + esc(ct('c.decks.dash')) + '</a>' +
					'<button type="button" class="rc-btn rc-btn--sm" data-un="' + d.id + '">' + esc(ct('c.decks.remove')) + '</button></div>';
			}).join('') + '</div>' : '<p class="rc-muted">' + esc(ct('c.decks.empty')) + '</p>') +
			(mine.length ? '<form class="rc-adddeck" id="rc-adddeck"><select class="rc-select" name="d">' + mine.map(function (d) { return '<option value="' + d.id + '">' + esc(d.title) + '</option>'; }).join('') + '</select>' +
				(cls.groupId ? '<label class="rc-check"><input type="checkbox" name="share" checked><span>' + esc(ct('c.decks.share')) + '</span></label>' : '') +
				'<button class="rc-btn rc-btn--primary" type="submit">' + esc(ct('c.decks.add')) + '</button></form>' : '<p class="rc-muted">' + esc(ct('c.nodecks')) + '</p>');
		var f = host.querySelector('#rc-adddeck');
		if (f) {
			f.addEventListener('submit', function (ev) {
				ev.preventDefault();
				RC.api.post('/api/classes/' + cls.id + '/assign', { deckId: Number(f.elements.d.value), share: f.elements.share ? f.elements.share.checked : false }).then(function (r) {
					RC.toast(ct('c.assigned') + (r && r.shared ? ' ' + ct('c.shared') : ''), 'success'); RC.fun.sound('good'); RC.app.route();
				}).catch(function (e) { RC.toast((e && e.message) || 'Error', 'error'); });
			});
		}
		Array.prototype.forEach.call(host.querySelectorAll('[data-un]'), function (b) {
			b.addEventListener('click', function () { RC.api.post('/api/classes/' + cls.id + '/unassign', { deckId: Number(b.getAttribute('data-un')) }).then(function () { RC.app.route(); }); });
		});
	}

	/* --------------------------------------------------------- library */

	function viewLibrary(m, route) {
		main(m);
		var q = route && route.query || {};
		var classId = q.class ? Number(q.class) : 0;
		var prof = RC.classes.profile || {};
		var cur = { schoolType: q.type || prof.schoolType || '', grade: q.grade || prof.grade || '', subject: q.subject || '' };
		var cascade = SC.cascade(cur, 'rc-lib');
		var pClass = classId ? RC.api.get('/api/classes/' + classId, { silent: true }).catch(function () { return null; }) : Promise.resolve(null);
		pClass.then(function (cls) {
			if (cls && !q.type && !prof.schoolType) { cur.schoolType = cls.schoolType; cur.grade = cls.grade; cur.subject = cls.subject; cascade = SC.cascade(cur, 'rc-lib'); }
			m.innerHTML = head(esc(ct('lib')), ct('lib.sub'), classId ? '#/classes/' + classId : '', '', '✨ Recall') +
				(cls ? '<p class="rc-note">🏫 ' + esc(ct('lib.toClass', { n: cls.name })) + '</p>' : '') +
				'<div class="rc-panel rc-panel--glass rc-libfilter"><form id="rc-libform">' + cascade.html + '</form></div><div id="rc-libgrid" class="rc-libgrid"></div>';
			var form = m.querySelector('#rc-libform');
			var grid = m.querySelector('#rc-libgrid');
			function draw() {
				var t = form.elements.schoolType.value, g = form.elements.grade.value, s = form.elements.subject.value;
				var list = RC.templates.list.filter(function (x) { return (!t || x.schoolType === t || (t === 'gesamtschule' && x.schoolType === 'gymnasium')) && (!g || x.grades.indexOf(g) >= 0) && (!s || x.subject === s); });
				grid.innerHTML = list.length ? list.map(function (x, i) {
					return '<article class="rc-tpl" style="--cc:' + SC.subjectColor(x.subject) + ';animation-delay:' + (i * 0.04) + 's"><span class="rc-tpl__ico">' + SC.subjectEmoji(x.subject) + '</span>' +
						'<h3>' + esc(x.title) + '</h3><p>' + esc(x.description) + '</p>' +
						'<span class="rc-tpl__meta">' + esc(SC.typeName(x.schoolType)) + ' · ' + esc(x.grades.length > 1 ? SC.gradeShort(x.grades[0]) + '–' + SC.gradeShort(x.grades[x.grades.length - 1]) : SC.gradeShort(x.grades[0])) + ' · ' + esc(ct('lib.cards', { n: x.cards.length })) + '</span>' +
						'<button type="button" class="rc-btn rc-btn--primary rc-btn--sm" data-tpl="' + x.id + '">' + esc(ct('lib.add')) + '</button></article>';
				}).join('') : '<p class="rc-muted">' + esc(ct('lib.none')) + '</p>';
				Array.prototype.forEach.call(grid.querySelectorAll('[data-tpl]'), function (b) {
					b.addEventListener('click', function () {
						b.disabled = true;
						RC.templates.install(b.getAttribute('data-tpl'), { grade: g || '' }).then(function (deck) {
							var after = cls ? RC.api.post('/api/classes/' + cls.id + '/assign', { deckId: deck.id, share: true }) : Promise.resolve();
							return after.then(function () {
								RC.toast(ct('lib.added', { t: deck.title }), 'success'); RC.fun.sound('win'); RC.fun.confetti({ count: 70 });
								if (RC.app && RC.app.state) { RC.app.state.decksAt = 0; }
								b.textContent = '✓'; b.classList.remove('rc-btn--primary');
								window.setTimeout(function () { window.location.hash = cls ? '#/classes/' + cls.id : '#/deck/' + deck.id; }, 700);
							});
						}).catch(function (e) { b.disabled = false; RC.toast((e && e.message) || 'Error', 'error'); });
					});
				});
			}
			cascade.bind(form, draw);
			draw();
		});
	}

	/* ------------------------------------------------- settings section */

	var profile = {};
	function settingsSection(settings) {
		profile = { role: settings.role || 'student', state: settings.state || '', schoolType: settings.schoolType || '', grade: settings.grade || '' };
		var casc = SC.cascade(profile, 'rc-pf', { noSubject: true });
		var html = '<section class="rc-panel rc-panel--glass" id="rc-school-panel"><div class="rc-panel__head"><h2 class="rc-panel__title">🏫 ' + esc(ct('school')) + '</h2></div>' +
			'<p class="rc-muted">' + esc(ct('school.hint')) + '</p>' +
			'<div class="rc-form__grid">' +
			field(ct('school.role'), 'rc-pf-role', '<select class="rc-select" id="rc-pf-role" name="role"><option value="student"' + (profile.role !== 'teacher' ? ' selected' : '') + '>🎒 ' + esc(ct('school.role.student')) + '</option><option value="teacher"' + (profile.role === 'teacher' ? ' selected' : '') + '>🧑‍🏫 ' + esc(ct('school.role.teacher')) + '</option></select>') +
			field(SC.st('state'), 'rc-pf-state', '<select class="rc-select" id="rc-pf-state" name="state">' + SC.stateOptions(profile.state) + '</select>') +
			'</div>' + casc.html + '</section>';
		return { html: html, bind: function (root) { casc.bind(root); } };
	}
	function collect(form) {
		var e = form.elements;
		return { role: e.role ? e.role.value : 'student', state: e.state ? e.state.value : '', schoolType: e.schoolType ? e.schoolType.value : '', grade: e.grade ? e.grade.value : '' };
	}

	/** "For your class" template suggestions on the home screen. */
	function decorateHome(main_) {
		if (!RC.templates || !main_ || !main_.isConnected) { return; }
		RC.api.get('/api/settings', { silent: true }).then(function (s) {
			profile = { role: s.role || 'student', state: s.state || '', schoolType: s.schoolType || '', grade: s.grade || '' };
			RC.classes.profile = profile;
			if (!main_.isConnected || main_.querySelector('.rc-forclass')) { return; }
			var list = RC.templates.list.filter(function (x) { return profile.schoolType && (x.schoolType === profile.schoolType || (profile.schoolType === 'gesamtschule' && x.schoolType === 'gymnasium')) && (!profile.grade || x.grades.indexOf(profile.grade) >= 0); }).slice(0, 6);
			var teacher = profile.role === 'teacher';
			var html = '<section class="rc-forclass"><div class="rc-forclass__head"><h2 class="rc-h2">' + (list.length ? '🎯 ' + esc(ct('lib.forYou')) : '✨ ' + esc(ct('lib'))) + '</h2><span class="rc-forclass__links">' +
				'<a class="rc-chipx" href="#/library">' + esc(ct('lib.all')) + ' →</a>' + (teacher ? '<a class="rc-chipx rc-chipx--accent" href="#/classes">🏫 ' + esc(ct('classes')) + ' →</a>' : '') + '</span></div>' +
				(list.length ? '<div class="rc-forclass__row">' + list.map(function (x) { return '<a class="rc-minitpl" style="--cc:' + SC.subjectColor(x.subject) + '" href="#/library?type=' + x.schoolType + '&grade=' + (x.grades[0] || '') + '&subject=' + x.subject + '"><span>' + SC.subjectEmoji(x.subject) + '</span><strong>' + esc(x.title) + '</strong></a>'; }).join('') + '</div>' : '') + '</section>';
			var hero = main_.querySelector('.rc-hero');
			var host = document.createElement('div'); host.innerHTML = html;
			if (hero && hero.nextSibling) { hero.parentNode.insertBefore(host.firstChild, hero.nextSibling); } else { main_.insertBefore(host.firstChild, main_.firstChild); }
		}).catch(function () { /* optional */ });
	}

	RC.classes = { list: viewList, page: viewClass, library: viewLibrary, settingsSection: settingsSection, collect: collect, decorateHome: decorateHome, profile: profile, t: ct };
})();
