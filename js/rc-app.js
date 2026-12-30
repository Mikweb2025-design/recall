/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — application shell, router and screens.
 * Depends on rc-i18n.js and rc-core.js; dispatches to rc-review / rc-charts /
 * rc-import when those modules are present.
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.core) {
		return;
	}
	if (RC.app) {
		return;
	}

	var t = RC.t;
	var esc = RC.esc;
	var icon = RC.icon;
	var md = RC.md;

	var state = {
		decks: null,
		decksAt: 0,
		decksError: null,
		filter: RC.storage.get('rc.deckFilter', 'all') || 'all',
		route: null,
		seq: 0,
		user: RC.config.user || ''
	};
	var refs = {};

	/* ---------------------------------------------------------------- shell */

	function safeColor(color) {
		return /^#[0-9a-f]{6}$/i.test(String(color || '')) ? color : '#0d9488';
	}

	/** Server roles are edit/learn; the UI calls them editor/learner. */
	function normRole(role) {
		if (role === 'edit') {
			return 'editor';
		}
		if (role === 'learn') {
			return 'learner';
		}
		return role || 'learner';
	}

	function navbarLink(key, href, glyph, labelKey) {
		return '<a class="rc-nav__link" href="' + href + '" data-nav="' + key + '">' +
			icon(glyph, 20) +
			'<span class="rc-nav__label">' + esc(t(labelKey)) + '</span>' +
			'</a>';
	}

	function bottomLink(key, href, glyph, labelKey) {
		return '<a class="rc-bottomnav__link" href="' + href + '" data-nav="' + key + '">' +
			icon(glyph, 22) +
			'<span class="rc-bottomnav__label">' + esc(t(labelKey)) + '</span>' +
			'</a>';
	}

	function avatar(name) {
		var letter = String(name || '?').charAt(0).toUpperCase();
		return '<span class="rc-avatar" aria-hidden="true">' + esc(letter) + '</span>';
	}

	function shellHtml() {
		var user = state.user;
		return (
			'<a class="rc-skip" href="#rc-main" data-skip>' + esc(t('skip.toContent')) + '</a>' +
			'<div class="rc-shell">' +
			'<aside class="rc-sidebar">' +
			'<a class="rc-brand" href="#/">' +
			'<span class="rc-brand__mark">' + icon('cards', 20) + '</span>' +
			'<span class="rc-brand__name">Recall</span>' +
			'</a>' +
			'<nav class="rc-nav" aria-label="' + esc(t('nav.primary')) + '">' +
			navbarLink('decks', '#/', 'layers', 'nav.decks') +
			navbarLink('review', '#/review', 'cards', 'nav.review') +
			navbarLink('play', '#/play', 'spark', 'nav.play') +
			navbarLink('library', '#/library', 'book', 'nav.library') +
			navbarLink('classes', '#/classes', 'group', 'nav.classes') +
			navbarLink('stats', '#/stats', 'stats', 'nav.stats') +
			navbarLink('blank', '#/blank', 'blank', 'nav.blank') +
			navbarLink('twins', '#/twins', 'twins', 'nav.twins') +
			navbarLink('lens', '#/lens', 'lens', 'nav.lens') +
			navbarLink('clock', '#/clock', 'dial', 'nav.clock') +
			navbarLink('garden', '#/garden', 'leaf', 'nav.garden') +
			navbarLink('exam', '#/exam', 'clock', 'nav.exam') +
			navbarLink('settings', '#/settings', 'settings', 'nav.settings') +
			'</nav>' +
			'<nav class="rc-nav rc-nav--secondary" aria-label="' + esc(t('nav.secondary')) + '">' +
			navbarLink('doctor', '#/doctor', 'info', 'nav.doctor') +
			navbarLink('app', '#/app', 'offline', 'nav.app') +
			navbarLink('import', '#/import', 'upload', 'nav.import') +
			navbarLink('admin', '#/admin', 'settings', 'nav.admin') +
			'</nav>' +
			'<div class="rc-sidebar__foot">' +
			(RC.config.home ? '<a class="rc-nclink" href="' + esc(RC.config.home) + '">☁️ Nextcloud</a>' : '') +
			'<div class="rc-user">' + avatar(user) +
			'<span class="rc-user__name">' + esc(user || t('app.name')) + '</span>' +
			'</div>' +
			'<p class="rc-net" id="rc-net" hidden></p>' +
			'</div>' +
			'</aside>' +
			'<div class="rc-main-col">' +
			'<header class="rc-topbar">' +
			'<a class="rc-topbar__brand" href="#/">' +
			'<span class="rc-brand__mark">' + icon('cards', 18) + '</span>' +
			'<span>Recall</span></a>' +
			(RC.config.home ? '<a class="rc-nclink" href="' + esc(RC.config.home) + '" aria-label="Nextcloud">☁️</a>' : '') +
			'<span class="rc-topbar__user">' + avatar(user) + '</span>' +
			'</header>' +
			'<main id="rc-main" class="rc-main" tabindex="-1"></main>' +
			'</div>' +
			'<nav class="rc-bottomnav" aria-label="' + esc(t('nav.primary')) + '">' +
			bottomLink('decks', '#/', 'layers', 'nav.decks') +
			bottomLink('review', '#/review', 'cards', 'nav.review') +
			bottomLink('play', '#/play', 'spark', 'nav.play') +
			bottomLink('stats', '#/stats', 'stats', 'nav.stats') +
			bottomLink('settings', '#/settings', 'settings', 'nav.settings') +
			'</nav>' +
			'</div>' +
			'<div id="rc-live" class="rc-sr" aria-live="polite" aria-atomic="true"></div>' +
			'<div id="rc-toasts" class="rc-toasts" aria-live="polite" aria-atomic="false"></div>' +
			'<div id="rc-modal-root"></div>'
		);
	}

	function buildShell(root) {
		root.innerHTML = shellHtml();
		refs.main = root.querySelector('#rc-main');
		refs.net = root.querySelector('#rc-net');
		try { if (RC.fun) { RC.fun.mountSidebar(); } } catch (e) { window.__rcErrors.push('sidebar: ' + e.message); }
		try { if (RC.pwa) { RC.pwa.mountBanner(); } } catch (e) { window.__rcErrors.push('pwa: ' + e.message); }
		try { if (RC.extras) { RC.extras.mountTools(); } } catch (e) { window.__rcErrors.push('tools: ' + e.message); }
		try { if (RC.roles) { RC.roles.apply(); RC.roles.load(); } } catch (e) { window.__rcErrors.push('roles: ' + e.message); }
		var skip = root.querySelector('[data-skip]');
		if (skip) {
			skip.addEventListener('click', function (ev) {
				ev.preventDefault();
				if (refs.main) {
					refs.main.focus();
					refs.main.scrollIntoView({ block: 'start' });
				}
			});
		}
		updateNet();
	}

	function setNavActive(key) {
		var links = document.querySelectorAll('#rc-root [data-nav]');
		Array.prototype.forEach.call(links, function (link) {
			var active = link.getAttribute('data-nav') === key;
			link.classList.toggle('is-active', active);
			if (active) {
				link.setAttribute('aria-current', 'page');
			} else {
				link.removeAttribute('aria-current');
			}
		});
	}

	function updateNet() {
		if (!refs.net) {
			return;
		}
		var online = navigator.onLine !== false;
		refs.net.hidden = online;
		if (!online) {
			refs.net.innerHTML = icon('offline', 15) + '<span>' + esc(t('common.offline')) + '</span>';
		}
	}

	function setDocTitle(text) {
		document.title = text ? text + ' · Recall' : 'Recall';
	}

	/* --------------------------------------------------------------- router */

	function parseRoute() {
		var hash = window.location.hash || '';
		if (hash.indexOf('#') === 0) {
			hash = hash.slice(1);
		}
		var qIndex = hash.indexOf('?');
		var path = qIndex >= 0 ? hash.slice(0, qIndex) : hash;
		var query = {};
		if (qIndex >= 0) {
			var params = new URLSearchParams(hash.slice(qIndex + 1));
			params.forEach(function (value, key) {
				query[key] = value;
			});
		}
		if (!path || path.charAt(0) !== '/') {
			path = '/' + path;
		}
		path = path.replace(/\/+$/, '');
		if (!path) {
			path = '/';
		}
		return { path: path, query: query };
	}

	/** Home with the fun hero (level, streak, quests) on top of the deck list. */
	function viewDecksFun(main, route, params, ctx) {
		var res = viewDecks(main, route, params, ctx);
		if (RC.fun) {
			Promise.resolve(res).then(function () {
				if (ctx.alive()) {
					RC.fun.decorateHome(main).then(function () {
						if (ctx.alive() && RC.classes) { RC.classes.decorateHome(main); }
						if (ctx.alive() && RC.roles) { RC.roles.cockpit(main); }
						if (ctx.alive() && RC.extras) { window.setTimeout(function () { if (ctx.alive()) { RC.extras.cardOfDay(main); } }, 600); }
					});
				}
			});
		}
		return res;
	}

	var ROUTES = [
		{ re: /^\/$/, view: viewDecksFun, nav: 'decks', title: 'titles.decks' },
		{ re: /^\/play$/, view: (RC.roles ? RC.roles.guard('games', function (m, r, p, c) { return RC.games ? RC.games.hub(m, r, p, c) : viewNotFound(m, r, p, c); }) : function (m, r, p, c) { return RC.games ? RC.games.hub(m, r, p, c) : viewNotFound(m, r, p, c); }), nav: 'play', title: 'titles.play' },
		{ re: /^\/play\/(memory|lightning|boss|balloon|rocket|scramble|mole)\/(\d+)$/, view: (RC.roles ? RC.roles.guard('games', function (m, r, p, c) { return RC.games ? RC.games.play(m, r, p, c) : viewNotFound(m, r, p, c); }) : function (m, r, p, c) { return RC.games ? RC.games.play(m, r, p, c) : viewNotFound(m, r, p, c); }), nav: 'play', title: 'titles.play' },
		{ re: /^\/achievements$/, view: function (m) { return RC.fun ? RC.fun.viewAchievements(m) : null; }, nav: 'achievements', title: 'titles.achievements' },
		{ re: /^\/deck\/new$/, view: (RC.roles ? RC.roles.guard('createDecks', viewDeckForm) : viewDeckForm), nav: 'decks', title: 'titles.deckNew' },
		{ re: /^\/deck\/(\d+)$/, view: viewDeck, nav: 'decks', title: 'titles.deck' },
		{ re: /^\/deck\/(\d+)\/edit$/, view: viewCards, nav: 'decks', title: 'titles.cards' },
		{ re: /^\/deck\/(\d+)\/meta$/, view: viewDeckForm, nav: 'decks', title: 'titles.deckEdit' },
		{ re: /^\/deck\/(\d+)\/class$/, view: viewClass, nav: 'decks', title: 'titles.class' },
		{ re: /^\/deck\/(\d+)\/quiz$/, view: viewQuiz, nav: 'decks', title: 'titles.quiz' },
		{ re: /^\/review(\/(\d+|all))?(\/done)?$/, view: viewReview, nav: 'review', title: 'titles.review' },
		{ re: /^\/admin$/, view: function (m, r, p, c) { return RC.roles ? RC.roles.guard('admin', RC.roles.admin)(m, r, p, c) : viewNotFound(m, r, p, c); }, nav: 'admin', title: 'titles.admin' },
		{ re: /^\/search$/, view: function (m, r, p, c) { return RC.extras ? RC.extras.search(m, r, p, c) : viewNotFound(m, r, p, c); }, nav: 'search', title: 'titles.search' },
		{ re: /^\/library$/, view: (RC.roles ? RC.roles.guard('createDecks', function (m, r, p, c) { return RC.classes ? RC.classes.library(m, r, p, c) : viewNotFound(m, r, p, c); }) : function (m, r, p, c) { return RC.classes ? RC.classes.library(m, r, p, c) : viewNotFound(m, r, p, c); }), nav: 'library', title: 'titles.library' },
		{ re: /^\/myclass\/(\d+)$/, view: function (m, r, p, c) { return RC.classes ? RC.classes.myclass(m, r, p, c) : viewNotFound(m, r, p, c); }, nav: 'decks', title: 'titles.classes' },
		{ re: /^\/live\/new$/, view: function (m, r, p, c) { return RC.liveBuilder && RC.roles ? RC.roles.guard('liveHost', RC.liveBuilder.view)(m, r, p, c) : viewNotFound(m, r, p, c); }, nav: 'classes', title: 'titles.live' },
		{ re: /^\/live$/, view: function (m, r, p, c) { return RC.live ? RC.live.joinView(m, r, p, c) : viewNotFound(m, r, p, c); }, nav: 'play', title: 'titles.live' },
		{ re: /^\/live\/(\d{6})$/, view: function (m, r, p, c) { return RC.live ? RC.live.joinView(m, r, p, c) : viewNotFound(m, r, p, c); }, nav: 'play', title: 'titles.live' },
		{ re: /^\/live\/host\/(\d{6})$/, view: function (m, r, p, c) { return RC.live ? RC.live.hostView(m, r, p, c) : viewNotFound(m, r, p, c); }, nav: 'play', title: 'titles.live' },
		{ re: /^\/classes$/, view: (RC.roles ? RC.roles.guard('classes', function (m, r, p, c) { return RC.classes ? RC.classes.list(m, r, p, c) : viewNotFound(m, r, p, c); }) : function (m, r, p, c) { return RC.classes ? RC.classes.list(m, r, p, c) : viewNotFound(m, r, p, c); }), nav: 'classes', title: 'titles.classes' },
		{ re: /^\/classes\/(new|\d+)$/, view: (RC.roles ? RC.roles.guard('classes', function (m, r, p, c) { return RC.classes ? RC.classes.page(m, r, p, c) : viewNotFound(m, r, p, c); }) : function (m, r, p, c) { return RC.classes ? RC.classes.page(m, r, p, c) : viewNotFound(m, r, p, c); }), nav: 'classes', title: 'titles.classes' },
		{ re: /^\/app$/, view: function (m, r, p, c) { return RC.pwa ? RC.pwa.view(m, r, p, c) : viewNotFound(m, r, p, c); }, nav: 'app', title: 'titles.app' },
		{ re: /^\/exam$/, view: function (m, r, p, c) { return RC.exam ? RC.exam.view(m, r, p, c) : viewNotFound(m, r, p, c); }, nav: 'exam', title: 'titles.exam' },
		{ re: /^\/garden$/, view: function (m, r, p, c) { return RC.garden ? RC.garden.view(m, r, p, c) : viewNotFound(m, r, p, c); }, nav: 'garden', title: 'titles.garden' },
		{ re: /^\/blank$/, view: function (m, r, p, c) { return RC.blank ? RC.blank.view(m, r, p, c) : viewNotFound(m, r, p, c); }, nav: 'blank', title: 'titles.blank' },
		{ re: /^\/twins$/, view: function (m, r, p, c) { return RC.twins ? RC.twins.view(m, r, p, c) : viewNotFound(m, r, p, c); }, nav: 'twins', title: 'titles.twins' },
		{ re: /^\/lens$/, view: function (m, r, p, c) { return RC.lens ? RC.lens.view(m, r, p, c) : viewNotFound(m, r, p, c); }, nav: 'lens', title: 'titles.lens' },
		{ re: /^\/clock$/, view: function (m, r, p, c) { return RC.clock ? RC.clock.view(m, r, p, c) : viewNotFound(m, r, p, c); }, nav: 'clock', title: 'titles.clock' },
		{ re: /^\/doctor$/, view: function (m, r, p, c) { return RC.doctor ? RC.doctor.view(m, r, p, c) : viewNotFound(m, r, p, c); }, nav: 'doctor', title: 'titles.doctor' },
		{ re: /^\/stats$/, view: viewStats, nav: 'stats', title: 'titles.stats' },
		{ re: /^\/import$/, view: (RC.roles ? RC.roles.guard('import', viewImport) : viewImport), nav: 'import', title: 'titles.import' },
		{ re: /^\/settings$/, view: viewSettings, nav: 'settings', title: 'titles.settings' }
	];

	function matchRoute(path) {
		for (var i = 0; i < ROUTES.length; i++) {
			var match = path.match(ROUTES[i].re);
			if (match) {
				return { route: ROUTES[i], params: match };
			}
		}
		return null;
	}

	function onRoute(opts) {
		opts = opts || {};
		RC.closeAllModals();
		var route = parseRoute();
		state.route = route;
		var found = matchRoute(route.path);
		var seq = ++state.seq;
		var ctx = {
			seq: seq,
			alive: function () { return seq === state.seq; }
		};
		var titleKey = found ? found.route.title : 'titles.notFound';
		setNavActive(found ? found.route.nav : null);
		setDocTitle(t(titleKey));
		if (!refs.main) {
			return;
		}
		refs.main.innerHTML = '';
		refs.main.setAttribute('aria-busy', 'true');
		if (!opts.initial) {
			refs.main.focus({ preventScroll: true });
			window.scrollTo(0, 0);
			RC.announce(t('a11y.routeChanged', { page: t(titleKey) }));
		}
		try {
			var result = found
				? found.route.view(refs.main, route, found.params, ctx)
				: viewNotFound(refs.main, route, null, ctx);
			if (result && typeof result.catch === 'function') {
				result.catch(function (err) {
					if (ctx.alive()) {
						viewFailure(refs.main, err, function () { onRoute(); });
					}
				});
			}
		} catch (err) {
			viewFailure(refs.main, err, function () { onRoute(); });
		}
	}

	function navigate(path) {
		var target = '#/' + String(path || '').replace(/^#?\/?/, '');
		if (window.location.hash === target) {
			onRoute();
		} else {
			window.location.hash = target;
		}
	}

	function setBusy(main, html) {
		main.setAttribute('aria-busy', 'true');
		main.innerHTML = html;
	}

	function finish(main) {
		main.removeAttribute('aria-busy');
		RC.animateRings(main);
	}

	function pageHead(opts) {
		var parts = ['<div class="rc-page-head' + (opts.compact ? ' rc-page-head--compact' : '') + '">'];
		if (opts.back) {
			parts.push('<a class="rc-back" href="' + opts.back + '">' + icon('back', 18) + '<span>' + esc(opts.backLabel || t('common.back')) + '</span></a>');
		}
		parts.push('<div class="rc-page-head__row">');
		parts.push('<div class="rc-page-head__text">');
		if (opts.eyebrow) {
			parts.push('<p class="rc-eyebrow">' + esc(opts.eyebrow) + '</p>');
		}
		parts.push('<h1 class="rc-h1">' + (opts.rawTitle || esc(opts.title || '')) + '</h1>');
		if (opts.sub) {
			parts.push('<p class="rc-sub">' + esc(opts.sub) + '</p>');
		}
		if (opts.meta) {
			parts.push('<p class="rc-meta-line">' + opts.meta + '</p>');
		}
		parts.push('</div>');
		if (opts.actions) {
			parts.push('<div class="rc-page-head__actions">' + opts.actions + '</div>');
		}
		parts.push('</div>');
		parts.push('</div>');
		return parts.join('');
	}

	/** First-run help: three steps and a one-tap demo deck, so the first review is a minute away. */
	function onboarding() {
		var box = document.createElement('section');
		box.className = 'rc-onboard';
		box.setAttribute('aria-labelledby', 'rc-onb-title');
		box.innerHTML = '<h2 class="rc-h2" id="rc-onb-title">' + esc(t('onb.title')) + '</h2>' +
			'<ol class="rc-onboard__steps">' +
			'<li><span class="rc-onboard__n" aria-hidden="true">1</span><span>' + esc(t('onb.s1')) + '</span></li>' +
			'<li><span class="rc-onboard__n" aria-hidden="true">2</span><span>' + esc(t('onb.s2')) + '</span></li>' +
			'<li><span class="rc-onboard__n" aria-hidden="true">3</span><span>' + esc(t('onb.s3')) + '</span></li>' +
			'</ol>' +
			'<button type="button" class="rc-btn rc-btn--fun" data-demo>' + esc(t('onb.demo')) + '</button>' +
			'<p class="rc-muted rc-onboard__note" data-demo-note hidden></p>';
		var btn = box.querySelector('[data-demo]');
		btn.addEventListener('click', function () {
			if (!RC.templates || !RC.templates.get('hauptstaedte')) { window.location.hash = '#/library'; return; }
			btn.disabled = true;
			box.querySelector('[data-demo-note]').hidden = false;
			box.querySelector('[data-demo-note]').textContent = t('onb.creating');
			RC.templates.install('hauptstaedte', {}).then(function (deck) {
				window.location.hash = '#/review/' + deck.id;
			}).catch(function (err) {
				btn.disabled = false;
				box.querySelector('[data-demo-note]').textContent = (err && err.message) || t('common.error');
			});
		});
		return box;
	}

	function viewFailure(main, err, retry) {
		main.removeAttribute('aria-busy');
		var status = err && err.status;
		if (status === 404) {
			main.replaceChildren(RC.ui.empty({
				icon: 'search',
				title: t('notFound.title'),
				text: t('notFound.text'),
				actionLabel: t('notFound.cta'),
				actionHref: '#/'
			}));
			return;
		}
		main.replaceChildren(RC.ui.error({
			title: status === 403 ? t('toast.forbidden') : t('common.error'),
			text: err && err.message && status !== 0 ? err.message : '',
			onRetry: retry
		}));
	}

	function viewNotFound(main, route, params, ctx) {
		main.removeAttribute('aria-busy');
		main.replaceChildren(RC.ui.empty({
			icon: 'search',
			title: t('notFound.title'),
			text: t('notFound.text'),
			actionLabel: t('notFound.cta'),
			actionHref: '#/'
		}));
	}

	/* -------------------------------------------------------------- decks */

	function deckCard(deck) {
		var role = deck.role || 'learner';
		var mastery = Math.max(0, Math.min(1, Number(deck.mastery) || 0));
		var color = safeColor(deck.color);
		var today = deck.today || {};
		var todo = (Number(today.due) || 0) + (Number(today.new) || 0);
		var cards = Number(deck.cards) || 0;
		var meta = [];
		if (deck.topic) {
			meta.push('<span>' + esc(deck.topic) + '</span>');
		}
		meta.push('<span class="rc-mono">' + esc(String(deck.lang || '').toUpperCase()) + '</span>');
		if (role !== 'owner') {
			meta.push('<span class="rc-badge rc-badge--accent">' + esc(t('decks.sharedBadge')) + '</span>');
		}
		if (RC.school) {
			RC.school.deckMeta(deck).forEach(function (bit) { meta.push('<span class="rc-badge rc-badge--school">' + esc(bit) + '</span>'); });
		}
		return (
			'<article class="rc-deck" style="--rc-deck-color:' + esc(color) + ';--deck-color:' + esc(color) + '">' +
			'<a class="rc-deck__hit" href="#/deck/' + Number(deck.id) + '">' +
			'<span class="rc-deck__spine" aria-hidden="true"></span>' +
			'<span class="rc-deck__main">' +
			'<span class="rc-deck__meta">' + meta.join('') + '</span>' +
			'<span class="rc-deck__title">' + esc(deck.title) + '</span>' +
			'<span class="rc-deck__desc">' + (deck.description ? esc(deck.description) : '&nbsp;') + '</span>' +
			'<span class="rc-deck__foot">' +
			'<span class="rc-deck__count">' + esc(t('decks.count', { n: cards })) + '</span>' +
			(todo > 0 ? '<span class="rc-chip rc-chip--accent">' + esc(t('decks.todayChip', { n: todo })) + '</span>' : '') +
			'</span>' +
			'</span>' +
			'<span class="rc-deck__ringwrap">' + RC.ring(mastery) +
			'<span class="rc-deck__pct" aria-hidden="true">' + Math.round(mastery * 100) + '%</span>' +
			'</span>' +
			'</a></article>'
		);
	}

	function filteredDecks() {
		var all = state.decks || [];
		if (state.subject) {
			all = all.filter(function (deck) { return deck.subject === state.subject; });
		}
		if (state.filter === 'mine') {
			return all.filter(function (deck) { return (deck.role || '') === 'owner'; });
		}
		if (state.filter === 'shared') {
			return all.filter(function (deck) { return (deck.role || '') !== 'owner'; });
		}
		return all;
	}

	function dueTotal(decks) {
		return (decks || []).reduce(function (sum, deck) {
			var today = deck.today || {};
			return sum + (Number(today.due) || 0);
		}, 0);
	}

	function renderDeckBody(main) {
		var body = main.querySelector('#rc-decks-body');
		if (!body) {
			return;
		}
		var metaEl = main.querySelector('#rc-decks-meta');
		if (state.decksError) {
			body.replaceChildren(RC.ui.error({
				title: t('decks.error'),
				text: state.decksError.message || '',
				onRetry: function () { loadDecks(main, true); }
			}));
			if (metaEl) {
				metaEl.textContent = '';
			}
			return;
		}
		var decks = filteredDecks();
		if (metaEl) {
			metaEl.textContent = state.decks ? t('decks.dueToday', { n: dueTotal(state.decks) }) : '';
		}
		if (!decks.length) {
			if (!state.decks || !state.decks.length) {
				body.replaceChildren(RC.ui.empty({
					icon: 'layers',
					title: t('decks.empty.title'),
					text: t('decks.empty.text'),
					actionLabel: t('decks.empty.cta'),
					actionHref: '#/deck/new'
				}));
				body.appendChild(onboarding());
			} else {
				body.replaceChildren(RC.ui.empty({
					icon: 'search',
					title: t('decks.emptyFiltered.title'),
					text: t('decks.emptyFiltered.text')
				}));
			}
			return;
		}
		body.innerHTML = '<div class="rc-deckgrid">' + decks.map(deckCard).join('') + '</div>';
	}

	function setDeckFilter(main, value) {
		state.filter = value;
		RC.storage.set('rc.deckFilter', value);
		var buttons = main.querySelectorAll('[data-filter]');
		Array.prototype.forEach.call(buttons, function (button) {
			button.setAttribute('aria-pressed', button.getAttribute('data-filter') === value ? 'true' : 'false');
		});
		renderDeckBody(main);
	}

	async function loadDecks(main, force) {
		var fresh = state.decks && Date.now() - state.decksAt < 20000;
		if (fresh && !force) {
			renderDeckBody(main);
			return;
		}
		var body = main.querySelector('#rc-decks-body');
		if (body) {
			body.innerHTML = RC.ui.deckSkeleton(6);
		}
		try {
			var data = await RC.api.get('/api/decks');
			state.decks = Array.isArray(data) ? data : Array.isArray(data && data.decks) ? data.decks : [];
			state.decksAt = Date.now();
			state.decksError = null;
		} catch (err) {
			state.decksError = err;
			if (!state.decks) {
				state.decks = null;
			}
		}
		renderDeckBody(main);
		finish(main);
	}

	async function viewDecks(main) {
		state.decksAt = state.decksAt || 0;
		setBusy(main, pageHead({
			eyebrow: t('app.name'),
			title: t('decks.title'),
			sub: t('decks.subtitle'),
			actions: '<a class="rc-btn rc-btn--primary" href="#/deck/new">' + icon('plus', 18) + '<span>' + esc(t('decks.create')) + '</span></a>'
		}) +
			'<div class="rc-toolbar">' +
			'<div class="rc-segmented" role="group" aria-label="' + esc(t('decks.filter')) + '">' +
			segButton('all', t('decks.filter.all')) +
			segButton('mine', t('decks.filter.mine')) +
			segButton('shared', t('decks.filter.shared')) +
			'</div>' +
			'<select class="rc-select rc-select--sm" id="rc-filter-subject" aria-label="' + esc(RC.school ? RC.school.st('subject') : '') + '" hidden></select>' +
			'<p class="rc-toolbar__meta" id="rc-decks-meta"></p>' +
			'</div>' +
			'<div id="rc-decks-body"></div>');
		var buttons = main.querySelectorAll('[data-filter]');
		Array.prototype.forEach.call(buttons, function (button) {
			button.setAttribute('aria-pressed', button.getAttribute('data-filter') === state.filter ? 'true' : 'false');
			button.addEventListener('click', function () {
				setDeckFilter(main, button.getAttribute('data-filter'));
			});
		});
		await loadDecks(main, false);
		var subSel = main.querySelector('#rc-filter-subject');
		if (subSel && RC.school && state.decks) {
			var used = {};
			state.decks.forEach(function (d) { if (d.subject) { used[d.subject] = 1; } });
			var keys = Object.keys(used);
			if (keys.length > 1) {
				subSel.innerHTML = '<option value="">' + esc(RC.school.st('subject')) + ': ' + esc(RC.school.st('any')) + '</option>' + keys.map(function (k) { return '<option value="' + k + '"' + (state.subject === k ? ' selected' : '') + '>' + esc(RC.school.subjectEmoji(k) + ' ' + RC.school.subjectName(k)) + '</option>'; }).join('');
				subSel.hidden = false;
				subSel.addEventListener('change', function () {
					state.subject = subSel.value;
					var body = main.querySelector('#rc-decks-body');
					if (body) { RC.app.route(); }
				});
			}
		}
	}

	function segButton(value, label) {
		return '<button type="button" class="rc-segmented__btn" data-filter="' + value + '" aria-pressed="' +
			(state.filter === value ? 'true' : 'false') + '">' + esc(label) + '</button>';
	}

	/* --------------------------------------------------------- deck detail */

	function phaseLabel(phase) {
		if (phase === 0) {
			return t('deck.counts.new');
		}
		if (phase === 2) {
			return t('deck.counts.review');
		}
		return t('deck.counts.learning');
	}

	function countPhases(cards) {
		var out = { new: 0, learning: 0, review: 0 };
		(cards || []).forEach(function (card) {
			var phase = Number(card.phase) || 0;
			if (phase === 0) {
				out.new++;
			} else if (phase === 2) {
				out.review++;
			} else {
				out.learning++;
			}
		});
		return out;
	}

	function cardRow(card, canEdit, deckId, withActions) {
		var id = Number(card.id);
		var phase = Number(card.phase) || 0;
		var dot = phase === 0 ? 'new' : phase === 2 ? 'review' : 'learning';
		var tags = Array.isArray(card.tags) ? card.tags : [];
		var tagHtml = tags.slice(0, 3).map(function (tag) {
			return '<span class="rc-tag">' + esc(tag) + '</span>';
		}).join('');
		if (tags.length > 3) {
			tagHtml += '<span class="rc-tag rc-tag--more">' + esc(t('deck.moreTags', { n: tags.length - 3 })) + '</span>';
		}
		var due;
		if (card.dueAt) {
			due = (Number(card.dueAt) * 1000) <= Date.now()
				? t('deck.dueNow')
				: t('deck.dueOn', { date: RC.fmt.date(Number(card.dueAt)) });
		} else {
			due = t('deck.newCard');
		}
		var edit = canEdit
			? '<a class="rc-iconbtn rc-iconbtn--sm" href="#/deck/' + Number(deckId) + '/edit?card=' + id + '" aria-label="' +
				esc(t('common.edit')) + '" title="' + esc(t('common.edit')) + '">' + icon('edit', 17) + '</a>'
			: '';
		var extra = '';
		if (withActions) {
			extra =
				'<button type="button" class="rc-iconbtn rc-iconbtn--sm" data-suspend="' + id + '" aria-pressed="' +
				(card.suspended ? 'true' : 'false') + '" aria-label="' + esc(t('deck.suspended')) + '" title="' +
				esc(t('deck.suspended')) + '">' + icon('clock', 17) + '</button>' +
				'<button type="button" class="rc-iconbtn rc-iconbtn--sm rc-iconbtn--danger" data-del="' + id + '" aria-label="' +
				esc(t('common.delete')) + '" title="' + esc(t('common.delete')) + '">' + icon('trash', 17) + '</button>';
		}
		return (
			'<article class="rc-cardrow' + (card.suspended ? ' is-suspended' : '') + '" data-card-id="' + id + '">' +
			'<div class="rc-cardrow__head">' +
			'<span class="rc-dot rc-dot--' + dot + '" aria-hidden="true"></span>' +
			'<button type="button" class="rc-cardrow__toggle" aria-expanded="false" aria-controls="rc-card-answer-' + id + '">' +
			'<span class="rc-cardrow__front">' + md(card.front) + '</span>' +
			'<span class="rc-cardrow__hint">' + icon('arrow', 14) + '<span>' + esc(t('deck.expand')) + '</span></span>' +
			'</button>' +
			'<div class="rc-cardrow__side">' +
			'<span class="rc-cardrow__due">' + esc(due) + '</span>' +
			(card.suspended ? '<span class="rc-badge">' + esc(t('deck.suspended')) + '</span>' : '') +
			edit +
			extra +
			'</div>' +
			'</div>' +
			(tagHtml ? '<div class="rc-tags">' + tagHtml + '</div>' : '') +
			'<div class="rc-cardrow__answer" id="rc-card-answer-' + id + '" hidden>' +
			'<p class="rc-cardrow__answer-label">' + esc(t('editor.back')) + '</p>' +
			'<div class="rc-prose">' + md(card.back) + '</div>' +
			'</div>' +
			'</article>'
		);
	}

	function wireCardRows(main) {
		var rows = main.querySelectorAll('.rc-cardrow');
		Array.prototype.forEach.call(rows, function (row) {
			var toggle = row.querySelector('.rc-cardrow__toggle');
			var answer = row.querySelector('.rc-cardrow__answer');
			if (!toggle || !answer) {
				return;
			}
			toggle.addEventListener('click', function () {
				var open = toggle.getAttribute('aria-expanded') !== 'true';
				toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
				answer.hidden = !open;
				row.classList.toggle('is-open', open);
				var hint = toggle.querySelector('.rc-cardrow__hint span');
				if (hint) {
					hint.textContent = open ? t('deck.collapse') : t('deck.expand');
				}
			});
		});
	}

	function deckMetaLine(deck, cardsCount) {
		var bits = [];
		if (deck.topic) {
			bits.push(esc(deck.topic));
		}
		bits.push('<span class="rc-mono">' + esc(String(deck.lang || '').toUpperCase()) + '</span>');
		bits.push(esc(t('deck.cardsCount', { n: cardsCount })));
		if (deck.owner && deck.role !== 'owner') {
			bits.push(esc(deck.owner));
		}
		if (deck.role && deck.role !== 'owner') {
			bits.push('<span class="rc-badge">' + esc(t('decks.role.' + normRole(deck.role))) + '</span>');
		}
		if (deck.updated) {
			bits.push(esc(t('decks.updated', { date: RC.fmt.date(deck.updated) })));
		}
		return bits.join('<span class="rc-dotsep" aria-hidden="true">·</span>');
	}

	function deckActions(deck) {
		var id = Number(deck.id);
		var role = deck.role || 'learner';
		var canEdit = role === 'owner' || normRole(role) === 'editor';
		var out = [];
		out.push('<a class="rc-btn rc-btn--primary" href="#/review/' + id + '">' + icon('cards', 18) + '<span>' + esc(t('deck.actions.review')) + '</span></a>');
		out.push('<a class="rc-btn" href="#/review/' + id + '?cram=1">' + esc(t('deck.actions.cram')) + '</a>');
		if (canEdit) {
			out.push('<a class="rc-btn" href="#/deck/' + id + '/edit">' + icon('edit', 18) + '<span>' + esc(t('deck.actions.edit')) + '</span></a>');
		}
		if (role === 'owner') {
			out.push('<button type="button" class="rc-btn" data-act="share">' + icon('share', 18) + '<span>' + esc(t('deck.actions.share')) + '</span></button>');
		}
		out.push('<a class="rc-btn" href="#/stats?deck=' + id + '">' + icon('stats', 18) + '<span>' + esc(t('deck.actions.stats')) + '</span></a>');
		out.push('<a class="rc-btn" href="#/blank?deck=' + id + '">' + icon('blank', 18) + '<span>' + esc(t('deck.actions.blank')) + '</span></a>');
		out.push('<a class="rc-btn" href="#/twins?deck=' + id + '">' + icon('twins', 18) + '<span>' + esc(t('deck.actions.twins')) + '</span></a>');
		out.push('<a class="rc-btn" href="#/lens?deck=' + id + '">' + icon('lens', 18) + '<span>' + esc(t('deck.actions.lens')) + '</span></a>');
		out.push('<a class="rc-btn" href="#/garden?deck=' + id + '">' + icon('leaf', 18) + '<span>' + esc(t('deck.actions.garden')) + '</span></a>');
		out.push('<a class="rc-btn" href="#/doctor?deck=' + id + '">' + icon('info', 18) + '<span>' + esc(t('deck.actions.doctor')) + '</span></a>');
		if (canEdit) {
			out.push('<a class="rc-btn rc-btn--quiet" href="#/deck/' + id + '/class">' + icon('users', 18) + '<span>' + esc(t('deck.actions.class')) + '</span></a>');
			out.push('<a class="rc-btn rc-btn--quiet" href="#/deck/' + id + '/quiz">' + icon('printer', 18) + '<span>' + esc(t('deck.actions.quiz')) + '</span></a>');
			out.push('<a class="rc-btn rc-btn--quiet" href="#/deck/' + id + '/meta">' + esc(t('deck.actions.details')) + '</a>');
		}
		return out.join('');
	}

	async function viewDeck(main, route, params, ctx) {
		var id = Number(params[1]);
		setBusy(main, RC.ui.detailSkeleton());
		var deck;
		var cardsData;
		try {
			var results = await Promise.all([
				RC.api.get('/api/decks/' + id),
				RC.api.get('/api/decks/' + id + '/cards')
			]);
			deck = results[0];
			cardsData = results[1] || {};
		} catch (err) {
			if (ctx && !ctx.alive()) { return; }
			main.removeAttribute('aria-busy');
			if (err.status === 404) {
				main.replaceChildren(RC.ui.empty({
					icon: 'search',
					title: t('deck.notFound'),
					text: t('titles.deck'),
					actionLabel: t('deck.back'),
					actionHref: '#/'
				}));
			} else {
				viewFailure(main, err, function () { onRoute(); });
			}
			return;
		}

		if (ctx && !ctx.alive()) { return; }
		var cards = Array.isArray(cardsData.cards) ? cardsData.cards : Array.isArray(cardsData) ? cardsData : [];
		var role = normRole(deck.role || cardsData.role);
		deck.role = role;
		var canEdit = role === 'owner' || normRole(role) === 'editor';
		var counts = countPhases(cards);
		var mastery = Math.max(0, Math.min(1, Number(deck.mastery) || 0));

		setDocTitle(deck.title || t('titles.deck'));
		main.innerHTML =
			pageHead({
				back: '#/',
				backLabel: t('deck.back'),
				eyebrow: deck.topic || t('app.name'),
				title: deck.title || t('titles.deck'),
				meta: deckMetaLine(deck, cards.length)
			}) +
			'<div class="rc-actions rc-actions--wrap">' + deckActions(deck) + '</div>' +
			(normRole(role) === 'learner' ? '<p class="rc-note">' + icon('info', 16) + '<span>' + esc(t('deck.readOnly')) + '</span></p>' : '') +
			'<div class="rc-tiles">' +
			'<div class="rc-tile"><span class="rc-tile__num">' + RC.fmt.number(counts.new) + '</span><span class="rc-tile__label">' + esc(t('deck.counts.new')) + '</span></div>' +
			'<div class="rc-tile"><span class="rc-tile__num">' + RC.fmt.number(counts.learning) + '</span><span class="rc-tile__label">' + esc(t('deck.counts.learning')) + '</span></div>' +
			'<div class="rc-tile"><span class="rc-tile__num">' + RC.fmt.number(counts.review) + '</span><span class="rc-tile__label">' + esc(t('deck.counts.review')) + '</span></div>' +
			'<div class="rc-tile rc-tile--ring">' + RC.ring(mastery) + '<span class="rc-tile__label">' + esc(t('deck.counts.mastered')) + '</span></div>' +
			'</div>' +
			'<section class="rc-panel" aria-labelledby="rc-cards-title">' +
			'<div class="rc-panel__head">' +
			'<h2 class="rc-panel__title" id="rc-cards-title">' + esc(t('editor.list')) + '</h2>' +
			'<p class="rc-panel__count" id="rc-cards-count">' + esc(t('deck.cardsCount', { n: cards.length })) + '</p>' +
			'</div>' +
			'<div class="rc-search">' +
			'<label class="rc-sr" for="rc-deck-search">' + esc(t('deck.search.label')) + '</label>' +
			icon('search', 18) +
			'<input id="rc-deck-search" type="search" class="rc-input rc-input--search" placeholder="' +
			esc(t('deck.search.placeholder')) + '" autocomplete="off" spellcheck="false">' +
			'</div>' +
			'<div id="rc-deck-cards" class="rc-cardlist">' + renderCardRows(cards, canEdit, id) + '</div>' +
			'</section>';

		finish(main);
		wireCardRows(main);
		wireDeckSearch(main, id, cards, canEdit);
		if (RC.extras && canEdit) { RC.extras.bulkPanel(main, id); }

		var shareBtn = main.querySelector('[data-act="share"]');
		if (shareBtn) {
			shareBtn.addEventListener('click', function () {
				openShareModal(deck);
			});
		}
	}

	function renderCardRows(cards, canEdit, deckId) {
		if (!cards.length) {
			return '<div class="rc-empty rc-empty--inline">' +
				'<span class="rc-empty__art">' + icon('cards', 26) + '</span>' +
				'<h3 class="rc-empty__title">' + esc(t('deck.empty.title')) + '</h3>' +
				'<p class="rc-empty__text">' + esc(t('deck.empty.text')) + '</p>' +
				(canEdit ? '<a class="rc-btn rc-btn--primary" href="#/deck/' + Number(deckId) + '/edit">' + icon('plus', 18) + '<span>' + esc(t('deck.empty.cta')) + '</span></a>' : '') +
				'</div>';
		}
		return cards.map(function (card) {
			return cardRow(card, canEdit, deckId);
		}).join('');
	}

	function wireDeckSearch(main, deckId, allCards, canEdit) {
		var input = main.querySelector('#rc-deck-search');
		var list = main.querySelector('#rc-deck-cards');
		var countEl = main.querySelector('#rc-cards-count');
		if (!input || !list) {
			return;
		}
		var seq = 0;
		var controller = null;
		var timer = 0;

		function paint(cards) {
			list.innerHTML = cards.length
				? renderCardRows(cards, canEdit, deckId)
				: '<div class="rc-empty rc-empty--inline"><span class="rc-empty__art">' + icon('search', 26) + '</span>' +
					'<h3 class="rc-empty__title">' + esc(t('deck.noResults.title')) + '</h3>' +
					'<p class="rc-empty__text">' + esc(t('deck.noResults.text')) + '</p></div>';
			if (countEl) {
				countEl.textContent = cards.length === allCards.length
					? t('deck.cardsCount', { n: cards.length })
					: t('deck.searchResults', { n: cards.length });
			}
			wireCardRows(main);
		}

		input.addEventListener('input', function () {
			var query = input.value.trim();
			window.clearTimeout(timer);
			if (!query) {
				if (controller) {
					controller.abort();
					controller = null;
				}
				paint(allCards);
				return;
			}
			timer = window.setTimeout(function () {
				var mySeq = ++seq;
				if (controller) {
					controller.abort();
				}
				controller = new AbortController();
				RC.api.get('/api/decks/' + deckId + '/cards?q=' + encodeURIComponent(query), {
					signal: controller.signal,
					silent: true
				}).then(function (data) {
					if (mySeq !== seq) {
						return;
					}
					var cards = Array.isArray(data && data.cards) ? data.cards : [];
					paint(cards);
				}).catch(function (err) {
					if (mySeq !== seq || (err && (err.code === 'aborted' || err.status === 0))) {
						return;
					}
					RC.toast(t('decks.error'), 'error');
				});
			}, 280);
		});
	}

		/* ------------------------------------------------------- deck form */

	var DECK_COLORS = [
		{ value: '#0d9488', key: 'colors.teal' },
		{ value: '#2563eb', key: 'colors.blue' },
		{ value: '#7c3aed', key: 'colors.violet' },
		{ value: '#e11d48', key: 'colors.rose' },
		{ value: '#d97706', key: 'colors.amber' },
		{ value: '#0891b2', key: 'colors.cyan' }
	];

	function appUrl(path) {
		var base = String(RC.config.apiBase || '').replace(/\/+$/, '');
		if (!base) {
			base = (window.OC && typeof window.OC.getRootPath === 'function' ? window.OC.getRootPath() : '') + '/index.php/apps/recall';
		}
		return base + '/' + String(path || '').replace(/^\/+/, '');
	}

	function langSelect(current, id) {
		var codes = (id === 'rc-set-lang' || !RC.school) ? ['de', 'en', 'it'] : RC.school.LANGS.map(function (l) { return l[0]; });
		return '<select class="rc-select" id="' + id + '" name="lang">' +
			codes.map(function (code) {
				return '<option value="' + code + '"' + (code === current ? ' selected' : '') + '>' +
					esc(RC.school && id !== 'rc-set-lang' ? RC.school.langName(code) : t('lang.' + code)) + '</option>';
			}).join('') + '</select>';
	}

	function fieldBlock(label, id, control, hint) {
		return '<div class="rc-field">' +
			'<label class="rc-field__label" for="' + id + '">' + esc(label) + '</label>' +
			control +
			(hint ? '<p class="rc-field__hint">' + esc(hint) + '</p>' : '') +
			'</div>';
	}

	function pageError(main, title, text) {
		main.removeAttribute('aria-busy');
		main.replaceChildren(RC.ui.empty({ icon: 'info', title: title, text: text }));
	}

	async function viewDeckForm(main, route, params) {
		var id = params && params[1] ? Number(params[1]) : 0;
		setBusy(main, RC.ui.detailSkeleton());
		var deck = {
			id: 0,
			title: '',
			description: '',
			lang: RC.i18n.lang() || 'de',
			topic: '',
			color: '#0d9488',
			dailyLimit: 100,
			role: 'owner'
		};
		if (id) {
			try {
				deck = await RC.api.get('/api/decks/' + id);
			} catch (err) {
				viewFailure(main, err, function () { onRoute(); });
				return;
			}
			if (deck.role !== 'owner' && normRole(deck.role) !== 'editor') {
				pageError(main, t('toast.forbidden'), t('deck.readOnly'));
				return;
			}
		}

		var swatches = DECK_COLORS.map(function (item) {
			var checked = String(deck.color || '').toLowerCase() === item.value;
			return '<label class="rc-swatch" title="' + esc(t(item.key)) + '">' +
				'<input type="radio" name="color" value="' + item.value + '"' + (checked ? ' checked' : '') + '>' +
				'<span class="rc-swatch__dot" style="background:' + item.value + '"></span>' +
				'<span class="rc-sr">' + esc(t(item.key)) + '</span>' +
				'</label>';
		}).join('');

		setDocTitle(id ? t('form.edit.title') : t('form.new.title'));
		main.innerHTML = pageHead({
			back: id ? '#/deck/' + id : '#/',
			backLabel: t('deck.back'),
			eyebrow: t('app.name'),
			title: id ? t('form.edit.title') : t('form.new.title'),
			sub: id ? (deck.title || '') : t('decks.subtitle')
		}) +
			'<form class="rc-form rc-form--wide" novalidate>' +
			fieldBlock(t('form.title'), 'rc-deck-title',
				'<input class="rc-input" id="rc-deck-title" name="title" maxlength="200" required value="' +
				esc(deck.title) + '" placeholder="' + esc(t('form.titlePlaceholder')) + '">') +
			fieldBlock(t('form.description'), 'rc-deck-desc',
				'<textarea class="rc-textarea" id="rc-deck-desc" name="description" rows="3" maxlength="2000" placeholder="' +
				esc(t('form.descriptionPlaceholder')) + '">' + esc(deck.description) + '</textarea>') +
			'<div class="rc-form__grid">' +
			fieldBlock(t('form.topic'), 'rc-deck-topic',
				'<input class="rc-input" id="rc-deck-topic" name="topic" maxlength="80" value="' + esc(deck.topic) + '">') +
			fieldBlock(t('form.lang'), 'rc-deck-lang', langSelect(deck.lang, 'rc-deck-lang')) +
			fieldBlock(t('form.dailyLimit'), 'rc-deck-limit',
				'<input class="rc-input" id="rc-deck-limit" name="dailyLimit" type="number" min="10" max="500" step="10" value="' +
				(Number(deck.dailyLimit) || 100) + '">', t('form.dailyLimitHint')) +
			'</div>' +
			'<div id="rc-school-fields"></div>' +
			'<fieldset class="rc-field rc-field--fieldset">' +
			'<legend class="rc-field__label">' + esc(t('form.color')) + '</legend>' +
			'<div class="rc-swatches" role="radiogroup" aria-label="' + esc(t('form.color')) + '">' + swatches + '</div>' +
			'</fieldset>' +
			'<p class="rc-form__error" id="rc-deck-error" role="alert" hidden></p>' +
			'<div class="rc-form__actions">' +
			'<button type="submit" class="rc-btn rc-btn--primary">' + icon(id ? 'check' : 'plus', 18) +
			'<span>' + esc(id ? t('form.save') : t('form.create')) + '</span></button>' +
			'<a class="rc-btn rc-btn--ghost" href="' + (id ? '#/deck/' + id : '#/') + '">' + esc(t('form.cancel')) + '</a>' +
			'</div>' +
			'</form>' +
			(id && deck.role === 'owner'
				? '<section class="rc-panel rc-panel--danger">' +
					'<div class="rc-panel__head"><h2 class="rc-panel__title">' + esc(t('form.danger')) + '</h2></div>' +
					'<p class="rc-muted">' + esc(t('form.delete.text')) + '</p>' +
					'<button type="button" class="rc-btn rc-btn--danger" data-act="delete">' +
					icon('trash', 18) + '<span>' + esc(t('form.delete.confirm')) + '</span></button>' +
				'</section>'
				: '');

		finish(main);

		var form = main.querySelector('.rc-form');
		var errorEl = main.querySelector('#rc-deck-error');
		if (RC.school) {
			var schoolHost = main.querySelector('#rc-school-fields');
			var casc = RC.school.cascade(deck, 'rc-dk');
			schoolHost.innerHTML = '<p class="rc-field__label rc-school-title">🏫 ' + esc(RC.school.st('type') + ' · ' + RC.school.st('grade') + ' · ' + RC.school.st('subject')) + '</p>' + casc.html;
			casc.bind(schoolHost, function () {
				var sub = form.elements.subject && form.elements.subject.value;
				if (sub && !id) { var sw = form.querySelector('input[name="color"][value="' + RC.school.subjectColor(sub).toLowerCase() + '"]'); if (sw) { sw.checked = true; } }
			});
			RC.school.bindTopicList(form, form.elements.topic);
		}
		form.addEventListener('submit', function (ev) {
			ev.preventDefault();
			var title = form.elements.title.value.trim();
			if (!title) {
				errorEl.textContent = t('form.titleRequired');
				errorEl.hidden = false;
				form.elements.title.focus();
				return;
			}
			var chosen = form.querySelector('input[name="color"]:checked');
			var payload = {
				title: title,
				description: form.elements.description.value,
				topic: form.elements.topic.value,
				lang: form.elements.lang.value,
				schoolType: form.elements.schoolType ? form.elements.schoolType.value : '',
				grade: form.elements.grade ? form.elements.grade.value : '',
				subject: form.elements.subject ? form.elements.subject.value : '',
				dailyLimit: Number(form.elements.dailyLimit.value) || 100,
				color: chosen ? chosen.value : '#0d9488'
			};
			var submit = form.querySelector('button[type="submit"]');
			submit.disabled = true;
			errorEl.hidden = true;
			var request = id ? RC.api.put('/api/decks/' + id, payload) : RC.api.post('/api/decks', payload);
			request.then(function (saved) {
				RC.toast(t(id ? 'form.saved' : 'form.created'), 'success');
				state.decksAt = 0;
				var target = id || (saved && saved.id);
				navigate(target ? 'deck/' + target : '');
			}).catch(function (err) {
				submit.disabled = false;
				errorEl.textContent = (err && err.message) || t('common.error');
				errorEl.hidden = false;
			});
		});

		var del = main.querySelector('[data-act="delete"]');
		if (del) {
			del.addEventListener('click', function () {
				RC.confirm({
					title: t('form.delete.title'),
					message: t('form.delete.text'),
					confirmLabel: t('form.delete.confirm'),
					danger: true
				}).then(function (ok) {
					if (!ok) {
						return;
					}
					RC.api.del('/api/decks/' + id).then(function () {
						RC.toast(t('form.deleted'), 'success');
						state.decksAt = 0;
						navigate('');
					}).catch(function () {
						RC.toast(t('common.error'), 'error');
					});
				});
			});
		}
	}

	/* ------------------------------------------------------ card editor */

	function cardSearchText(card) {
		return String((card.front || '') + ' ' + (card.back || '') + ' ' + (Array.isArray(card.tags) ? card.tags.join(' ') : '')).toLowerCase();
	}

	async function viewCards(main, route, params) {
		var id = Number(params[1]);
		var editId = Number(route.query.card || 0);
		setBusy(main, RC.ui.detailSkeleton());
		var deck;
		var data;
		try {
			var results = await Promise.all([
				RC.api.get('/api/decks/' + id),
				RC.api.get('/api/decks/' + id + '/cards')
			]);
			deck = results[0];
			data = results[1] || {};
		} catch (err) {
			viewFailure(main, err, function () { onRoute(); });
			return;
		}

		var cards = Array.isArray(data.cards) ? data.cards : [];
		var role = deck.role || data.role || 'learner';
		var canEdit = role === 'owner' || normRole(role) === 'editor';
		if (!canEdit) {
			pageError(main, t('toast.forbidden'), t('deck.readOnly'));
			return;
		}
		var editing = editId ? cards.filter(function (card) { return Number(card.id) === editId; })[0] : null;

		setDocTitle(t('editor.title') + ' · ' + (deck.title || ''));
		main.innerHTML = pageHead({
			back: '#/deck/' + id,
			backLabel: t('deck.back'),
			eyebrow: deck.title || t('app.name'),
			title: t('editor.title'),
			sub: t('editor.list'),
			actions: '<a class="rc-btn rc-btn--quiet" href="#/deck/' + id + '">' + icon('back', 18) +
				'<span>' + esc(t('deck.actions.details')) + '</span></a>'
		}) +
			'<div class="rc-editor">' +
			'<section class="rc-panel rc-editor__form" aria-labelledby="rc-card-form-title">' +
			'<div class="rc-panel__head"><h2 class="rc-panel__title" id="rc-card-form-title">' +
			esc(editing ? t('editor.editCard') : t('editor.newCard')) + '</h2></div>' +
			'<form class="rc-form" novalidate>' +
			fieldBlock(t('editor.front'), 'rc-card-front',
				'<textarea class="rc-textarea" id="rc-card-front" name="front" rows="4" maxlength="2000" required>' +
				esc(editing ? editing.front : '') + '</textarea>') +
			fieldBlock(t('editor.back'), 'rc-card-back',
				'<textarea class="rc-textarea" id="rc-card-back" name="back" rows="6" maxlength="4000" required>' +
				esc(editing ? editing.back : '') + '</textarea>') +
			fieldBlock(t('editor.tags'), 'rc-card-tags',
				'<input class="rc-input" id="rc-card-tags" name="tags" maxlength="300" value="' +
				esc(editing && Array.isArray(editing.tags) ? editing.tags.join(', ') : '') + '">',
				t('editor.tagsHint')) +
			'<div class="rc-preview" id="rc-card-preview" aria-live="polite">' +
			'<p class="rc-preview__label">' + esc(t('editor.preview')) + '</p>' +
			'<div class="rc-preview__body"><div class="rc-prose" data-preview-front></div>' +
			'<div class="rc-prose rc-preview__back" data-preview-back></div></div>' +
			'</div>' +
			'<p class="rc-form__error" role="alert" hidden></p>' +
			'<p class="rc-muted rc-form__hint">' + esc(t('editor.shortcut')) + '</p>' +
			'<div class="rc-form__actions">' +
			'<button type="submit" class="rc-btn rc-btn--primary">' + icon('check', 18) +
			'<span>' + esc(editing ? t('editor.save') : t('editor.add')) + '</span></button>' +
			(editing ? '<button type="button" class="rc-btn rc-btn--danger" data-act="delete-card">' +
				icon('trash', 18) + '<span>' + esc(t('editor.delete.confirm')) + '</span></button>' : '') +
			'</div>' +
			'</form>' +
			'</section>' +
			'<section class="rc-panel rc-editor__list" aria-labelledby="rc-card-list-title">' +
			'<div class="rc-panel__head">' +
			'<h2 class="rc-panel__title" id="rc-card-list-title">' + esc(t('editor.list')) + '</h2>' +
			'<p class="rc-panel__count" id="rc-cards-count">' + esc(t('deck.cardsCount', { n: cards.length })) + '</p>' +
			'</div>' +
			'<div class="rc-search">' + icon('search', 18) +
			'<label class="rc-sr" for="rc-card-search">' + esc(t('editor.search')) + '</label>' +
			'<input id="rc-card-search" type="search" class="rc-input rc-input--search" placeholder="' +
			esc(t('editor.search')) + '" autocomplete="off"></div>' +
			'<div class="rc-cardlist" id="rc-card-list">' + renderCardRows(cards, true, id) + '</div>' +
			'</section>' +
			'</div>';

		finish(main);
		wireCardRows(main);

		var form = main.querySelector('.rc-editor__form .rc-form');
		var errorEl = form.querySelector('.rc-form__error');
		var frontPreview = main.querySelector('[data-preview-front]');
		var backPreview = main.querySelector('[data-preview-back]');

		function paintPreview() {
			frontPreview.innerHTML = md(form.elements.front.value) || '<span class="rc-muted">' + esc(t('editor.previewEmpty')) + '</span>';
			backPreview.innerHTML = md(form.elements.back.value);
			backPreview.hidden = !form.elements.back.value.trim();
		}
		paintPreview();
		form.elements.front.addEventListener('input', paintPreview);
		form.elements.back.addEventListener('input', paintPreview);

		function submitCard(addNext) {
			var front = form.elements.front.value.trim();
			var back = form.elements.back.value.trim();
			if (!front) {
				errorEl.textContent = t('editor.frontRequired');
				errorEl.hidden = false;
				form.elements.front.focus();
				return;
			}
			if (!back) {
				errorEl.textContent = t('editor.backRequired');
				errorEl.hidden = false;
				form.elements.back.focus();
				return;
			}
			var payload = { front: front, back: back, tags: form.elements.tags.value };
			var buttons = form.querySelectorAll('button');
			Array.prototype.forEach.call(buttons, function (button) { button.disabled = true; });
			errorEl.hidden = true;
			var request = editing
				? RC.api.put('/api/cards/' + Number(editing.id), payload)
				: RC.api.post('/api/decks/' + id + '/cards', payload);
			request.then(function () {
				RC.toast(t(editing ? 'editor.updated' : 'editor.added'), 'success');
				if (addNext && !editing) {
					form.reset();
					paintPreview();
					Array.prototype.forEach.call(buttons, function (button) { button.disabled = false; });
					form.elements.front.focus();
					return;
				}
				navigate('deck/' + id + '/edit');
			}).catch(function (err) {
				Array.prototype.forEach.call(buttons, function (button) { button.disabled = false; });
				errorEl.textContent = (err && err.message) || t('editor.saveError');
				errorEl.hidden = false;
			});
		}

		form.addEventListener('submit', function (ev) {
			ev.preventDefault();
			submitCard(ev.submitter && ev.submitter.getAttribute('data-next') === '1');
		});
		form.addEventListener('keydown', function (ev) {
			if ((ev.metaKey || ev.ctrlKey) && ev.key === 'Enter') {
				ev.preventDefault();
				submitCard(true);
			}
		});

		var deleteBtn = form.querySelector('[data-act="delete-card"]');
		if (deleteBtn) {
			deleteBtn.addEventListener('click', function () {
				RC.confirm({
					title: t('editor.delete.title'),
					message: t('editor.delete.text'),
					confirmLabel: t('editor.delete.confirm'),
					danger: true
				}).then(function (ok) {
					if (!ok) {
						return;
					}
					RC.api.del('/api/cards/' + Number(editing.id)).then(function () {
						RC.toast(t('editor.deleted'), 'success');
						navigate('deck/' + id + '/edit');
					}).catch(function () {
						RC.toast(t('common.error'), 'error');
					});
				});
			});
		}

		var list = main.querySelector('#rc-card-list');
		var countEl = main.querySelector('#rc-cards-count');
		var search = main.querySelector('#rc-card-search');
		var visible = cards;

		function paintList() {
			list.innerHTML = renderCardRows(visible, true, id);
			if (countEl) {
				countEl.textContent = visible.length === cards.length
					? t('deck.cardsCount', { n: visible.length })
					: t('deck.searchResults', { n: visible.length });
			}
			wireCardRows(main);
			wireRowActions();
		}

		function wireRowActions() {
			Array.prototype.forEach.call(list.querySelectorAll('[data-suspend]'), function (button) {
				button.addEventListener('click', function () {
					var cardId = Number(button.getAttribute('data-suspend'));
					var card = cards.filter(function (item) { return Number(item.id) === cardId; })[0];
					var next = !(card && card.suspended);
					button.disabled = true;
					RC.api.post('/api/cards/' + cardId + '/suspend', { suspended: next }).then(function () {
						if (card) {
							card.suspended = next;
						}
						paintList();
					}).catch(function () {
						button.disabled = false;
						RC.toast(t('common.error'), 'error');
					});
				});
			});
			Array.prototype.forEach.call(list.querySelectorAll('[data-del]'), function (button) {
				button.addEventListener('click', function () {
					var cardId = Number(button.getAttribute('data-del'));
					RC.confirm({
						title: t('editor.delete.title'),
						message: t('editor.delete.text'),
						confirmLabel: t('editor.delete.confirm'),
						danger: true
					}).then(function (ok) {
						if (!ok) {
							return;
						}
						RC.api.del('/api/cards/' + cardId).then(function () {
							cards = cards.filter(function (item) { return Number(item.id) !== cardId; });
							visible = visible.filter(function (item) { return Number(item.id) !== cardId; });
							RC.toast(t('editor.deleted'), 'success');
							paintList();
						}).catch(function () {
							RC.toast(t('common.error'), 'error');
						});
					});
				});
			});
		}

		wireRowActions();
		if (search) {
			search.addEventListener('input', function () {
				var query = search.value.trim().toLowerCase();
				visible = !query ? cards : cards.filter(function (card) {
					return cardSearchText(card).indexOf(query) >= 0;
				});
				paintList();
			});
		}
	}

	/* ------------------------------------------------------ class view */

	function phaseBar(label, value, total) {
		var n = Number(value) || 0;
		var pct = total > 0 ? Math.round((n / total) * 100) : 0;
		return '<div class="rc-bar-row">' +
			'<span class="rc-bar-row__label">' + esc(label) + '</span>' +
			'<span class="rc-bar-row__track"><i style="width:' + pct + '%"></i></span>' +
			'<span class="rc-bar-row__value">' + RC.fmt(n) + '</span>' +
			'</div>';
	}

	async function viewClass(main, route, params) {
		var id = Number(params[1]);
		setBusy(main, RC.ui.detailSkeleton());
		var deck;
		var stats;
		try {
			var results = await Promise.all([
				RC.api.get('/api/decks/' + id),
				RC.api.get('/api/decks/' + id + '/stats')
			]);
			deck = results[0];
			stats = results[1] || {};
		} catch (err) {
			viewFailure(main, err, function () { onRoute(); });
			return;
		}
		if (!stats.classStats) {
			pageError(main, t('toast.forbidden'), t('deck.readOnly'));
			return;
		}
		var phases = stats.phases || {};
		var phaseTotal = (Number(phases[0]) || 0) + (Number(phases[1]) || 0) + (Number(phases[2]) || 0) + (Number(phases[3]) || 0);
		var weak = Array.isArray(stats.weak) ? stats.weak : [];

		setDocTitle(t('titles.class') + ' · ' + (deck.title || ''));
		main.innerHTML = pageHead({
			back: '#/deck/' + id,
			backLabel: t('deck.back'),
			eyebrow: deck.title || t('app.name'),
			title: t('titles.class'),
			sub: t('className.subtitle'),
			actions: '<button type="button" class="rc-btn rc-btn--primary" data-act="csv">' + icon('download', 18) +
				'<span>' + esc(t('className.csv')) + '</span></button>'
		}) +
			'<div class="rc-tiles">' +
			'<div class="rc-tile"><span class="rc-tile__num">' + RC.fmt(stats.learners || 0) + '</span>' +
			'<span class="rc-tile__label">' + esc(t('className.learners')) + '</span></div>' +
			'<div class="rc-tile"><span class="rc-tile__num">' + RC.fmt(stats.reviews || 0) + '</span>' +
			'<span class="rc-tile__label">' + esc(t('className.reviews')) + '</span></div>' +
			'<div class="rc-tile"><span class="rc-tile__num">' + Math.round((Number(stats.retention) || 0) * 100) + '%</span>' +
			'<span class="rc-tile__label">' + esc(t('className.retention')) + '</span></div>' +
			'<div class="rc-tile rc-tile--ring">' + RC.ring(stats.mastery || 0) +
			'<span class="rc-tile__label">' + esc(t('className.mastery')) + '</span></div>' +
			'</div>' +
			'<section class="rc-panel"><div class="rc-panel__head"><h2 class="rc-panel__title">' +
			esc(t('className.phases')) + '</h2></div>' +
			phaseBar(t('className.phase.new'), phases[0], phaseTotal) +
			phaseBar(t('className.phase.learning'), phases[1], phaseTotal) +
			phaseBar(t('className.phase.review'), phases[2], phaseTotal) +
			phaseBar(t('className.phase.relearning'), phases[3], phaseTotal) +
			'</section>' +
			'<section class="rc-panel"><div class="rc-panel__head"><h2 class="rc-panel__title">' +
			esc(t('className.weak')) + '</h2></div>' +
			(weak.length
				? '<div class="rc-weaklist">' + weak.map(function (card) {
					return '<div class="rc-weaklist__row"><span class="rc-weaklist__front">' + md(card.front) + '</span>' +
						'<span class="rc-weaklist__meta">' + esc(t('className.againRate', { percent: Math.round((Number(card.rate) || 0) * 100) })) + '</span></div>';
				}).join('') + '</div>'
				: '<p class="rc-muted">' + esc(t('className.none')) + '</p>') +
			'</section>';

		finish(main);

		var csv = main.querySelector('[data-act="csv"]');
		if (csv) {
			csv.addEventListener('click', function () {
				csv.disabled = true;
				RC.download('/api/decks/' + id + '/class.csv', 'recall-class-' + id + '.csv')
					.catch(function () { RC.toast(t('common.error'), 'error'); })
					.then(function () { csv.disabled = false; });
			});
		}
	}

	/* ----------------------------------------------------------- quiz */

	async function viewQuiz(main, route, params) {
		var id = Number(params[1]);
		setBusy(main, RC.ui.detailSkeleton());
		var deck;
		try {
			deck = await RC.api.get('/api/decks/' + id);
		} catch (err) {
			viewFailure(main, err, function () { onRoute(); });
			return;
		}
		setDocTitle(t('titles.quiz') + ' · ' + (deck.title || ''));
		main.innerHTML = pageHead({
			back: '#/deck/' + id,
			backLabel: t('deck.back'),
			eyebrow: deck.title || t('app.name'),
			title: t('titles.quiz'),
			sub: t('quiz.subtitle')
		}) +
			'<div class="rc-quiz">' +
			'<form class="rc-form rc-panel" novalidate>' +
			'<div class="rc-form__grid">' +
			fieldBlock(t('quiz.mode'), 'rc-quiz-mode',
				'<select class="rc-select" id="rc-quiz-mode" name="mode">' +
				'<option value="weak">' + esc(t('quiz.mode.weak')) + '</option>' +
				'<option value="random">' + esc(t('quiz.mode.random')) + '</option>' +
				'</select>') +
			fieldBlock(t('quiz.count'), 'rc-quiz-count',
				'<input class="rc-input" id="rc-quiz-count" name="count" type="number" min="1" max="50" value="10">') +
			fieldBlock(t('quiz.columns'), 'rc-quiz-columns',
				'<select class="rc-select" id="rc-quiz-columns" name="columns">' +
				'<option value="1">1</option><option value="2">2</option></select>') +
			fieldBlock(t('quiz.tags'), 'rc-quiz-tags',
				'<input class="rc-input" id="rc-quiz-tags" name="tags" maxlength="200" placeholder="' +
				esc(t('editor.tagsHint')) + '">') +
			'</div>' +
			'<label class="rc-check"><input type="checkbox" name="answers" value="1" checked>' +
			'<span>' + esc(t('quiz.answers')) + '</span></label>' +
			'<p class="rc-form__error" role="alert" hidden></p>' +
			'<div class="rc-form__actions">' +
			'<button type="submit" class="rc-btn rc-btn--primary">' + icon('printer', 18) +
			'<span>' + esc(t('quiz.build')) + '</span></button>' +
			'<a class="rc-btn rc-btn--ghost" href="#/deck/' + id + '">' + esc(t('form.cancel')) + '</a>' +
			'</div>' +
			'</form>' +
			'<p class="rc-muted">' + esc(t('quiz.hint')) + '</p>' +
			'<div id="rc-quiz-result"></div>' +
			'</div>';
		finish(main);

		var form = main.querySelector('.rc-form');
		var errorEl = form.querySelector('.rc-form__error');
		var result = main.querySelector('#rc-quiz-result');
		form.addEventListener('submit', function (ev) {
			ev.preventDefault();
			var options = {
				mode: form.elements.mode.value,
				count: Number(form.elements.count.value) || 10,
				columns: Number(form.elements.columns.value) || 1,
				tags: form.elements.tags.value,
				answers: form.elements.answers.checked
			};
			var submit = form.querySelector('button[type="submit"]');
			submit.disabled = true;
			errorEl.hidden = true;
			RC.api.post('/api/decks/' + id + '/quiz', options).then(function (data) {
				submit.disabled = false;
				var count = Number(data.count) || 0;
				if (!count) {
					result.replaceChildren(RC.ui.empty({ icon: 'info', title: t('quiz.error'), text: t('deck.empty.text') }));
					return;
				}
				var query = ['mode=' + encodeURIComponent(options.mode), 'count=' + encodeURIComponent(options.count),
					'columns=' + encodeURIComponent(options.columns), 'answers=' + (options.answers ? '1' : '0')];
				if (options.tags) {
					query.push('tags=' + encodeURIComponent(options.tags));
				}
				result.innerHTML = '<section class="rc-panel"><div class="rc-panel__head">' +
					'<h2 class="rc-panel__title">' + esc(data.title || '') + '</h2>' +
					'<p class="rc-panel__count">' + esc(t('quiz.generated', { n: count })) + '</p></div>' +
					'<p class="rc-muted">' + esc(t('quiz.hint')) + '</p>' +
					'<div class="rc-form__actions"><a class="rc-btn rc-btn--primary" target="_blank" rel="noopener" href="' +
					esc(appUrl('/api/decks/' + id + '/quiz.pdf?' + query.join('&'))) + '">' + icon('printer', 18) +
					'<span>' + esc(t('quiz.open')) + '</span></a></div></section>';
			}).catch(function (err) {
				submit.disabled = false;
				errorEl.textContent = (err && err.message) || t('quiz.error');
				errorEl.hidden = false;
			});
		});
	}

	/* --------------------------------------------------------- review */

	async function reviewPicker(main) {
		setBusy(main, pageHead({
			eyebrow: t('app.name'),
			title: t('review.title'),
			sub: t('review.pickDeck')
		}) + '<div id="rc-review-pick">' + RC.ui.deckSkeleton(3) + '</div>');
		var decks;
		try {
			var dd = await RC.api.get('/api/decks');
			decks = Array.isArray(dd) ? dd : Array.isArray(dd && dd.decks) ? dd.decks : [];
		} catch (err) {
			viewFailure(main, err, function () { onRoute(); });
			return;
		}
		decks = Array.isArray(decks) ? decks : [];
		var body = main.querySelector('#rc-review-pick');
		if (!body) {
			return;
		}
		if (!decks.length) {
			body.replaceChildren(RC.ui.empty({
				icon: 'cards',
				title: t('decks.empty.title'),
				text: t('decks.empty.text'),
				actionLabel: t('decks.empty.cta'),
				actionHref: '#/deck/new'
			}));
			finish(main);
			return;
		}
		body.innerHTML = '<div class="rc-reviewpick">' + decks.map(function (deck) {
			var today = deck.today || {};
			var due = Number(today.due) || 0;
			var fresh = Number(today.new) || 0;
			var total = due + fresh;
			return '<a class="rc-reviewpick__item" href="#/review/' + Number(deck.id) + '">' +
				'<span class="rc-reviewpick__dot" style="background:' + safeColor(deck.color) + '"></span>' +
				'<span class="rc-reviewpick__main">' +
				'<span class="rc-reviewpick__title">' + esc(deck.title) + '</span>' +
				'<span class="rc-reviewpick__meta">' + esc(t('review.sub', { due: due, new: fresh })) + '</span>' +
				'</span>' +
				(total > 0
					? '<span class="rc-chip rc-chip--accent">' + esc(t('decks.todayChip', { n: total })) + '</span>'
					: '<span class="rc-chip">' + esc(t('common.none')) + '</span>') +
				icon('arrow', 18) +
				'</a>';
		}).join('') + '</div>';
		finish(main);
		if (RC.extras) { RC.extras.allBanner(main); }
	}

	function viewReview(main, route, params) {
		main.removeAttribute('aria-busy');
		var token = params && params[2] ? String(params[2]) : '';
		if (token === '') {
			return reviewPicker(main);
		}
		if (token === 'all' && !params[3]) {
			main.innerHTML = '';
			var allNode = document.createElement('div');
			allNode.className = 'rc-review-host';
			main.appendChild(allNode);
			RC.mountReview(allNode, { deckId: 'all' });
			finish(main);
			return;
		}
		if (token === 'all') {
			return reviewPicker(main);
		}
		var id = Number(token);
		if (!id) {
			return reviewPicker(main);
		}
		if (typeof RC.mountReview !== 'function') {
			pageError(main, t('review.moduleMissing'), t('common.error'));
			return;
		}
		main.innerHTML = '';
		main.removeAttribute('aria-busy');
		var node = document.createElement('div');
		node.className = 'rc-review-host';
		main.appendChild(node);
		RC.mountReview(node, { deckId: id, cram: route.query && route.query.cram === '1', focus: route.query && route.query.focus, card: route.query && route.query.card });
		finish(main);
	}

	/* ---------------------------------------------------------- stats */

	function monthBars(months) {
		var rows = (months || []).slice(-12);
		if (!rows.length) {
			return '<p class="rc-muted">' + esc(t('stats.empty.text')) + '</p>';
		}
		var max = 1;
		rows.forEach(function (row) { max = Math.max(max, Number(row.reviews) || 0); });
		return '<div class="rc-months">' + rows.map(function (row) {
			var n = Number(row.reviews) || 0;
			var pct = Math.round((n / max) * 100);
			return '<div class="rc-months__row">' +
				'<span class="rc-months__label">' + esc(row.month) + '</span>' +
				'<span class="rc-months__track"><i style="width:' + pct + '%"></i></span>' +
				'<span class="rc-months__value">' + RC.fmt(n) + '</span>' +
				'</div>';
		}).join('') + '</div>';
	}

	async function viewStats(main, route) {
		setBusy(main, RC.ui.detailSkeleton());
		var data;
		try {
			data = await RC.api.get('/api/stats');
		} catch (err) {
			viewFailure(main, err, function () { onRoute(); });
			return;
		}
		var deckId = Number((route.query && route.query.deck) || 0);
		var deckStats = null;
		if (deckId) {
			try {
				deckStats = await RC.api.get('/api/decks/' + deckId + '/stats');
			} catch (err) {
				deckStats = null;
			}
		}
		var totals = data.totals || {};
		var streak = data.streak || {};
		var decks = Array.isArray(data.decks) ? data.decks : [];
		var deckTitle = '';
		decks.forEach(function (deck) {
			if (Number(deck.id) === deckId) {
				deckTitle = deck.title;
			}
		});

		main.innerHTML = pageHead({
			eyebrow: t('app.name'),
			title: t('stats.title'),
			sub: t('stats.subtitle'),
			actions: '<span class="rc-chip rc-chip--accent">' + icon('spark', 16) +
				'<span>' + esc(t('stats.streak') + ': ' + RC.fmt(streak.current || 0)) + '</span></span>'
		}) +
			'<div class="rc-tiles">' +
			'<div class="rc-tile"><span class="rc-tile__num">' + RC.fmt(totals.reviews || 0) + '</span>' +
			'<span class="rc-tile__label">' + esc(t('stats.reviews')) + '</span></div>' +
			'<div class="rc-tile"><span class="rc-tile__num">' + Math.round((Number(data.retention) || 0) * 100) + '%</span>' +
			'<span class="rc-tile__label">' + esc(t('stats.retention')) + '</span></div>' +
			'<div class="rc-tile"><span class="rc-tile__num">' + RC.fmt(data.minutes || 0) + '</span>' +
			'<span class="rc-tile__label">' + esc(t('stats.minutes')) + '</span></div>' +
			'<div class="rc-tile"><span class="rc-tile__num">' + RC.fmt(streak.longest || data.longestStreak || 0) + '</span>' +
			'<span class="rc-tile__label">' + esc(t('stats.longestStreak')) + '</span></div>' +
			'</div>' +
			'<section class="rc-panel"><div class="rc-panel__head"><h2 class="rc-panel__title">' +
			esc(t('stats.heatmap')) + '</h2></div><div class="rc-heat-wrap" data-heat></div>' +
			'<div class="rc-legend"><span>' + esc(t('stats.less')) + '</span>' +
			'<i class="rc-heat-c rc-heat-l0"></i><i class="rc-heat-c rc-heat-l1"></i><i class="rc-heat-c rc-heat-l2"></i>' +
			'<i class="rc-heat-c rc-heat-l3"></i><i class="rc-heat-c rc-heat-l4"></i>' +
			'<span>' + esc(t('stats.more')) + '</span></div></section>' +
			'<div class="rc-split">' +
			'<section class="rc-panel"><div class="rc-panel__head"><h2 class="rc-panel__title">' +
			esc(t('stats.months')) + '</h2></div>' + monthBars(data.months) + '</section>' +
			'<section class="rc-panel"><div class="rc-panel__head"><h2 class="rc-panel__title">' +
			esc(t('stats.forecast')) + '</h2></div><div class="rc-forecast" data-forecast></div></section>' +
			'</div>' +
			'<section class="rc-panel"><div class="rc-panel__head"><h2 class="rc-panel__title">' +
			esc(t('stats.decks')) + '</h2></div>' +
			(decks.length
				? '<div class="rc-deckstats">' + decks.map(function (deck) {
					return '<a class="rc-deckstats__row' + (Number(deck.id) === deckId ? ' is-active' : '') +
						'" href="#/stats?deck=' + Number(deck.id) + '">' +
						'<span class="rc-deckstats__dot" style="background:' + safeColor(deck.color) + '"></span>' +
						'<span class="rc-deckstats__title">' + esc(deck.title) + '</span>' +
						'<span class="rc-deckstats__meta">' + esc(t('deck.cardsCount', { n: deck.cards || 0 })) + '</span>' +
						'<span class="rc-deckstats__meta">' + esc(t('stats.retention') + ': ' + Math.round((Number(deck.mastery) || 0) * 100) + '%') + '</span>' +
						RC.ring(deck.mastery || 0) +
						'</a>';
				}).join('') + '</div>'
				: '<p class="rc-muted">' + esc(t('stats.empty.text')) + '</p>') +
			'</section>' +
			(deckStats ? deckStatsPanel(deckId, deckTitle, deckStats) : '');

		finish(main);

		var heat = main.querySelector('[data-heat]');
		if (heat && window.RC_CHARTS) {
			try {
				heat.appendChild(window.RC_CHARTS.heatmap(data.heatmap || data.days || [], data.today));
			} catch (e) { /* the chart is optional */ }
		}
		var forecast = main.querySelector('[data-forecast]');
		if (forecast && window.RC_CHARTS) {
			try {
				forecast.appendChild(window.RC_CHARTS.bars(data.forecast || {}, 640));
			} catch (e) { /* the chart is optional */ }
		}
		var csv = main.querySelector('[data-act="deck-csv"]');
		if (csv) {
			csv.addEventListener('click', function () {
				csv.disabled = true;
				RC.download('/api/decks/' + deckId + '/class.csv', 'recall-class-' + deckId + '.csv')
					.catch(function () { RC.toast(t('common.error'), 'error'); })
					.then(function () { csv.disabled = false; });
			});
		}
	}

	function deckStatsPanel(id, title, stats) {
		var ratings = stats.ratings || {};
		var list = [1, 2, 3, 4].map(function (rating) { return Number(ratings[rating]) || 0; });
		return '<section class="rc-panel">' +
			'<div class="rc-panel__head"><h2 class="rc-panel__title">' + esc(title || t('titles.deck')) + '</h2>' +
			'<p class="rc-panel__count">' + esc(t('deck.cardsCount', { n: stats.total || 0 })) + '</p></div>' +
			'<div class="rc-tiles rc-tiles--small">' +
			'<div class="rc-tile"><span class="rc-tile__num">' + RC.fmt(stats.reviews || 0) + '</span>' +
			'<span class="rc-tile__label">' + esc(t('stats.reviews')) + '</span></div>' +
			'<div class="rc-tile"><span class="rc-tile__num">' + Math.round((Number(stats.retention) || 0) * 100) + '%</span>' +
			'<span class="rc-tile__label">' + esc(t('stats.retention')) + '</span></div>' +
			'<div class="rc-tile rc-tile--ring">' + RC.ring(stats.mastery || 0) +
			'<span class="rc-tile__label">' + esc(t('deck.counts.mastered')) + '</span></div>' +
			'</div>' +
			'<h3 class="rc-h3">' + esc(t('stats.ratings')) + '</h3>' +
			'<div data-ratings></div>' +
			(stats.classStats
				? '<div class="rc-form__actions"><button type="button" class="rc-btn" data-act="deck-csv">' +
					icon('download', 18) + '<span>' + esc(t('className.csv')) + '</span></button></div>'
				: '') +
			'</section>';
	}

	/* --------------------------------------------------------- import */

	function uploadForm(path, formData) {
		return fetch(appUrl(path), {
			method: 'POST',
			credentials: 'same-origin',
			headers: {
				requesttoken: RC.config.requestToken || '',
				Accept: 'application/json'
			},
			body: formData
		}).then(function (res) {
			return res.json().catch(function () { return {}; }).then(function (data) {
				if (!res.ok) {
					var err = new Error((data && (data.message || data.error)) || ('HTTP ' + res.status));
					err.status = res.status;
					err.data = data;
					throw err;
				}
				return data;
			});
		});
	}

	async function viewImport(main) {
		setBusy(main, RC.ui.detailSkeleton());
		var decks = [];
		try {
			var data = await RC.api.get('/api/decks');
			decks = Array.isArray(data) ? data : Array.isArray(data && data.decks) ? data.decks : [];
		} catch (err) {
			decks = [];
		}
		setDocTitle(t('import.title'));
		main.innerHTML = pageHead({
			eyebrow: t('app.name'),
			title: t('import.title'),
			sub: t('import.subtitle')
		}) +
			'<form class="rc-form rc-panel rc-importform" novalidate>' +
			'<fieldset class="rc-field rc-field--fieldset">' +
			'<legend class="rc-field__label">' + esc(t('import.title')) + '</legend>' +
			'<div class="rc-segmented" role="radiogroup" aria-label="' + esc(t('import.title')) + '">' +
			'<label class="rc-segmented__btn"><input type="radio" name="kind" value="csv" checked>' +
			'<span>' + esc(t('import.csv')) + '</span></label>' +
			'<label class="rc-segmented__btn"><input type="radio" name="kind" value="anki">' +
			'<span>' + esc(t('import.anki')) + '</span></label>' +
			'</div>' +
			'</fieldset>' +
			'<div class="rc-dropzone" data-drop>' +
			icon('upload', 26) +
			'<p class="rc-dropzone__title">' + esc(t('import.drop')) + '</p>' +
			'<input type="file" name="file" accept=".csv,.tsv,.txt,.apkg" required aria-label="' + esc(t('import.file', 'File')) + '">' +
			'</div>' +
			'<div class="rc-form__grid">' +
			fieldBlock(t('import.target'), 'rc-import-deck',
				'<select class="rc-select" id="rc-import-deck" name="deckId">' +
				'<option value="">' + esc(t('import.newDeck')) + '</option>' +
				decks.map(function (deck) {
					return '<option value="' + Number(deck.id) + '">' + esc(deck.title) + '</option>';
				}).join('') + '</select>') +
			fieldBlock(t('import.deckTitle'), 'rc-import-title',
				'<input class="rc-input" id="rc-import-title" name="title" maxlength="200" placeholder="' +
				esc(t('title_placeholder')) + '">') +
			fieldBlock(t('import.lang'), 'rc-import-lang', langSelect(RC.i18n.lang() || 'de', 'rc-import-lang')) +
			'</div>' +
			'<p class="rc-muted">' + esc(t('csv_hint')) + '</p>' +
			'<p class="rc-form__error" role="alert" hidden></p>' +
			'<div class="rc-form__actions">' +
			'<button type="submit" class="rc-btn rc-btn--primary">' + icon('upload', 18) +
			'<span>' + esc(t('import.start')) + '</span></button>' +
			'</div>' +
			'</form>' +
			'<div id="rc-import-result"></div>';
		finish(main);

		var form = main.querySelector('.rc-importform');
		var errorEl = form.querySelector('.rc-form__error');
		var result = main.querySelector('#rc-import-result');
		var drop = form.querySelector('[data-drop]');
		var fileInput = form.elements.file;
		var submit = form.querySelector('button[type="submit"]');

		fileInput.addEventListener('change', function () {
			var name = fileInput.files && fileInput.files[0] ? fileInput.files[0].name : '';
			var label = drop.querySelector('.rc-dropzone__title');
			if (label) {
				label.textContent = name || t('import.drop');
			}
			/* Pick the matching tab so an .apkg is never sent as CSV (and the other way round). */
			var want = /\.apkg$/i.test(name) ? 'anki' : (name ? 'csv' : '');
			var radio = want ? form.querySelector('input[name="kind"][value="' + want + '"]') : null;
			if (radio && !radio.checked) { radio.checked = true; radio.dispatchEvent(new Event('change', { bubbles: true })); }
		});

		form.addEventListener('submit', function (ev) {
			ev.preventDefault();
			if (!fileInput.files || !fileInput.files[0]) {
				errorEl.textContent = t('import.error');
				errorEl.hidden = false;
				return;
			}
			var kind = (form.querySelector('input[name="kind"]:checked') || {}).value || 'csv';
			var body = new FormData();
			body.append('file', fileInput.files[0]);
			if (form.elements.deckId.value) {
				body.append('deckId', form.elements.deckId.value);
			}
			if (form.elements.title.value.trim()) {
				body.append('title', form.elements.title.value.trim());
			}
			body.append('lang', form.elements.lang.value);
			errorEl.hidden = true;
			submit.disabled = true;
			submit.classList.add('is-busy');
			result.innerHTML = '<p class="rc-muted">' + esc(t('importing')) + '</p>';
			uploadForm('/api/import/' + kind, body).then(function (data) {
				submit.disabled = false;
				submit.classList.remove('is-busy');
				state.decksAt = 0;
				result.innerHTML = '<section class="rc-panel rc-import-done"><div class="rc-panel__head">' +
					'<h2 class="rc-panel__title">' + esc(t('import_done')) + '</h2></div>' +
					'<p class="rc-muted">' + esc(t('imported_n', { n: Number(data.imported) || 0 })) +
					' · ' + esc(t('skipped_n', { n: Number(data.skipped) || 0 })) + '</p>' +
					(data.message ? '<p class="rc-muted">' + esc(data.message) + '</p>' : '') +
					(data.deckId
						? '<div class="rc-form__actions"><a class="rc-btn rc-btn--primary" href="#/deck/' +
							Number(data.deckId) + '">' + esc(t('deck.back')) + '</a></div>'
						: '') +
					'</section>';
				RC.toast(t('import_done'), 'success');
			}).catch(function (err) {
				submit.disabled = false;
				submit.classList.remove('is-busy');
				result.innerHTML = '';
				errorEl.textContent = (err && err.message) || t('import.error');
				errorEl.hidden = false;
			});
		});
	}

	/* ------------------------------------------------------- settings */

	async function viewSettings(main) {
		setBusy(main, RC.ui.detailSkeleton());
		var settings;
		try {
			settings = await RC.api.get('/api/settings');
		} catch (err) {
			viewFailure(main, err, function () { onRoute(); });
			return;
		}
		setDocTitle(t('settings.title'));
		var schoolSec = RC.classes ? RC.classes.settingsSection(settings) : null;
		main.innerHTML = pageHead({
			eyebrow: t('app.name'),
			title: t('settings.title'),
			sub: t('settings.subtitle')
		}) +
			'<form class="rc-settingsform" novalidate>' +
			'<section class="rc-panel"><div class="rc-panel__head"><h2 class="rc-panel__title">' +
			esc(t('settings.study')) + '</h2></div>' +
			'<div class="rc-form__grid">' +
			fieldBlock(t('settings.newPerDay'), 'rc-set-new',
				'<input class="rc-input" id="rc-set-new" name="newPerDay" type="number" min="0" max="200" value="' +
				(Number(settings.newPerDay) || 0) + '">', t('settings.newPerDayHint')) +
			fieldBlock(t('settings.dailyLimit'), 'rc-set-limit',
				'<input class="rc-input" id="rc-set-limit" name="dailyLimit" type="number" min="10" max="500" value="' +
				(Number(settings.dailyLimit) || 100) + '">', t('settings.dailyLimitHint')) +
			fieldBlock(t('settings.dueRatio'), 'rc-set-ratio',
				'<input class="rc-input" id="rc-set-ratio" name="dueRatio" type="range" min="0" max="1" step="0.05" value="' +
				(Number(settings.dueRatio) || 0.6) + '">', t('settings.dueRatioHint')) +
			'</div></section>' +
			'<section class="rc-panel"><div class="rc-panel__head"><h2 class="rc-panel__title">' +
			esc(t('settings.notifications')) + '</h2></div>' +
			'<label class="rc-check"><input type="checkbox" name="notifications"' + (settings.notifications ? ' checked' : '') + '>' +
			'<span>' + esc(t('settings.notificationsHint')) + '</span></label>' +
			'<label class="rc-check"><input type="checkbox" name="reminder"' + (settings.reminder ? ' checked' : '') + '>' +
			'<span>' + esc(t('settings.reminderTime')) + '</span></label>' +
			fieldBlock(t('settings.reminderTime'), 'rc-set-reminder',
				'<input class="rc-input" id="rc-set-reminder" name="reminderTime" type="time" value="' +
				esc(settings.reminderTime || '16:00') + '">', t('settings.reminderTimeHint')) +
			'</section>' +
			'<section class="rc-panel"><div class="rc-panel__head"><h2 class="rc-panel__title">' +
			esc(t('settings.appearance')) + '</h2></div>' +
			'<div class="rc-form__grid">' +
			fieldBlock(t('settings.theme'), 'rc-set-theme',
				'<select class="rc-select" id="rc-set-theme" name="theme">' +
				['system', 'light', 'dark'].map(function (mode) {
					return '<option value="' + mode + '"' + (settings.theme === mode ? ' selected' : '') + '>' +
						esc(t('settings.theme.' + (mode === 'system' ? 'auto' : mode))) + '</option>';
				}).join('') + '</select>') +
			fieldBlock(t('settings.language'), 'rc-set-lang', langSelect(settings.lang || RC.i18n.lang() || 'de', 'rc-set-lang'), t('settings.languageHint')) +
			'</div></section>' +
			(schoolSec ? schoolSec.html : '') +
			'<div class="rc-form__actions">' +
			'<button type="submit" class="rc-btn rc-btn--primary">' + icon('check', 18) +
			'<span>' + esc(t('settings.save')) + '</span></button>' +
			'</div>' +
			'<p class="rc-form__error" role="alert" hidden></p>' +
			'</form>' +
			'<section class="rc-panel"><div class="rc-panel__head"><h2 class="rc-panel__title">' +
			esc(t('settings.data')) + '</h2></div>' +
			'<p class="rc-muted">' + esc(t('settings.exportHint')) + '</p>' +
			'<div class="rc-form__actions">' +
			'<button type="button" class="rc-btn" data-act="export">' + icon('download', 18) +
			'<span>' + esc(t('settings.export')) + '</span></button>' +
			'<button type="button" class="rc-btn rc-btn--danger" data-act="purge">' + icon('trash', 18) +
			'<span>' + esc(t('settings.purge.confirm')) + '</span></button>' +
			'</div>' +
			'<p class="rc-muted">' + esc(t('settings.purgeHint')) + '</p></section>' +
			'<section class="rc-panel"><div class="rc-panel__head"><h2 class="rc-panel__title">' +
			esc(t('settings.storage')) + '</h2></div>' +
			'<p class="rc-muted" data-storage>' + esc(t('settings.storageUnknown')) + '</p>' +
			'<p class="rc-muted" data-queue>' + esc(t('settings.queue')) + '</p></section>';
		finish(main);

		var form = main.querySelector('.rc-settingsform');
		var errorEl = form.querySelector('.rc-form__error');
		if (schoolSec) { schoolSec.bind(form); }
		form.addEventListener('submit', function (ev) {
			ev.preventDefault();
			var submit = form.querySelector('button[type="submit"]');
			var payload = {
				newPerDay: Number(form.elements.newPerDay.value) || 0,
				dailyLimit: Number(form.elements.dailyLimit.value) || 100,
				dueRatio: Number(form.elements.dueRatio.value) || 0.6,
				notifications: form.elements.notifications.checked,
				reminder: form.elements.reminder.checked,
				reminderTime: form.elements.reminderTime.value || '16:00',
				theme: form.elements.theme.value,
				lang: form.elements.lang.value
			};
			if (RC.classes) { Object.assign(payload, RC.classes.collect(form)); }
			submit.disabled = true;
			errorEl.hidden = true;
			RC.api.post('/api/settings', payload).then(function (res) {
				submit.disabled = false;
				RC.toast(t('settings.saved'), 'success');
				RC.theme.set(payload.theme);
				if (res && res.settings) {
					state.settings = res.settings;
				}
				if (RC.fun) { RC.fun.loadProfile(); }
				if (payload.lang !== (RC.i18n.lang() || '')) {
					try { window.localStorage.setItem('rc.lang', payload.lang); } catch (e) { /* ignore */ }
					if (RC.i18n.setLang) { RC.i18n.setLang(payload.lang); }
					window.setTimeout(function () { window.location.reload(); }, 250);
				}
			}).catch(function (err) {
				submit.disabled = false;
				errorEl.textContent = (err && err.message) || t('settings.saveError');
				errorEl.hidden = false;
			});
		});

		var exportBtn = main.querySelector('[data-act="export"]');
		if (exportBtn) {
			exportBtn.addEventListener('click', function () {
				exportBtn.disabled = true;
				RC.download('/api/settings/export', 'recall-export.json')
					.catch(function () { RC.toast(t('settings.exportError'), 'error'); })
					.then(function () { exportBtn.disabled = false; });
			});
		}

		var purgeBtn = main.querySelector('[data-act="purge"]');
		if (purgeBtn) {
			purgeBtn.addEventListener('click', function () {
				RC.confirm({
					title: t('settings.purge.title'),
					message: t('settings.purge.text'),
					confirmLabel: t('settings.purge.confirm'),
					danger: true
				}).then(function (ok) {
					if (!ok) {
						return;
					}
					RC.api.post('/api/settings/purge', {}).then(function () {
						RC.toast(t('settings.purge.done'), 'success');
						state.decksAt = 0;
					}).catch(function () {
						RC.toast(t('common.error'), 'error');
					});
				});
			});
		}

		var storageEl = main.querySelector('[data-storage]');
		var queueEl = main.querySelector('[data-queue]');
		if (storageEl && RC.storageUsage) {
			RC.storageUsage().then(function (usage) {
				if (!storageEl) {
					return;
				}
				storageEl.textContent = usage
					? t('settings.storageUsed', { size: RC.bytes(usage.usage) })
					: t('settings.storageUnknown');
			});
		}
		if (queueEl && RC.queueCount) {
			RC.queueCount().then(function (count) {
				if (!queueEl) {
					return;
				}
				queueEl.textContent = t('settings.queuePending', { n: Number(count) || 0 });
			});
		}
	}

	/* ---------------------------------------------------------- share */

	function shareRow(share) {
		var kindLabel = share.kind === 'group' ? t('share.kindGroup') : t('share.kindUser');
		return '<div class="rc-share-row" data-share="' + Number(share.id) + '">' +
			'<span class="rc-share-row__icon">' + icon(share.kind === 'group' ? 'group' : 'user', 18) + '</span>' +
			'<span class="rc-share-row__main">' +
			'<span class="rc-share-row__name">' + esc(share.target) + '</span>' +
			'<span class="rc-share-row__meta">' + esc(kindLabel) + ' · ' + esc(t('share.role.' + (share.role === 'edit' ? 'edit' : 'learn'))) + '</span>' +
			'</span>' +
			'<button type="button" class="rc-iconbtn rc-iconbtn--sm" data-remove="' + Number(share.id) + '" aria-label="' +
			esc(t('share.remove')) + '" title="' + esc(t('share.remove')) + '">' + icon('trash', 17) + '</button>' +
			'</div>';
	}

	function openShareModal(deck) {
		var id = Number(deck.id);
		var chosen = null;
		var searching = 0;
		var timer = 0;
		var body = document.createElement('div');
		body.className = 'rc-share';
		body.innerHTML =
			'<p class="rc-muted">' + esc(t('share.subtitle')) + '</p>' +
			'<div class="rc-share__list" data-list><p class="rc-muted">' + esc(t('common.loading')) + '</p></div>' +
			'<h3 class="rc-h3">' + esc(t('share.add')) + '</h3>' +
			'<div class="rc-search">' + icon('search', 18) +
			'<label class="rc-sr" for="rc-share-q">' + esc(t('share.search')) + '</label>' +
			'<input id="rc-share-q" type="search" class="rc-input rc-input--search" placeholder="' +
			esc(t('share.searchPlaceholder')) + '" autocomplete="off"></div>' +
			'<div class="rc-share__results" data-results></div>' +
			'<div class="rc-share__controls">' +
			'<label class="rc-field__label" for="rc-share-role">' + esc(t('share.roleLabel')) + '</label>' +
			'<select class="rc-select" id="rc-share-role">' +
			'<option value="learn">' + esc(t('share.role.learn')) + '</option>' +
			'<option value="edit">' + esc(t('share.role.edit')) + '</option>' +
			'</select>' +
			'<button type="button" class="rc-btn rc-btn--primary" data-add disabled>' + icon('plus', 18) +
			'<span>' + esc(t('share.add')) + '</span></button>' +
			'</div>' +
			'<p class="rc-share__hint">' + esc(t('share.searchHint')) + '</p>';

		var modal = RC.modal({ title: t('share.title'), body: body, size: 'md' });
		var list = body.querySelector('[data-list]');
		var results = body.querySelector('[data-results]');
		var input = body.querySelector('#rc-share-q');
		var role = body.querySelector('#rc-share-role');
		var addBtn = body.querySelector('[data-add]');

		function loadShares() {
			return RC.api.get('/api/decks/' + id + '/shares').then(function (rows) {
				var shares = Array.isArray(rows) ? rows : [];
				if (!shares.length) {
					list.innerHTML = '<p class="rc-muted">' + esc(t('share.empty')) + '</p>' +
						'<p class="rc-share__hint">' + esc(t('share.ownerNote')) + '</p>';
					return;
				}
				list.innerHTML = shares.map(shareRow).join('') +
					'<p class="rc-share__hint">' + esc(t('share.ownerNote')) + '</p>';
				Array.prototype.forEach.call(list.querySelectorAll('[data-remove]'), function (button) {
					button.addEventListener('click', function () {
						var shareId = Number(button.getAttribute('data-remove'));
						RC.confirm({
							title: t('share.remove.title'),
							message: t('share.remove.text'),
							confirmLabel: t('share.remove.confirm'),
							danger: true
						}).then(function (ok) {
							if (!ok) {
								return;
							}
							RC.api.del('/api/shares/' + shareId).then(function () {
								RC.toast(t('share.removed'), 'success');
								loadShares();
							}).catch(function () {
								RC.toast(t('share.error'), 'error');
							});
						});
					});
				});
			}).catch(function (err) {
				list.innerHTML = '<p class="rc-muted">' + esc((err && err.message) || t('share.error')) + '</p>';
			});
		}

		function paintResults(data) {
			chosen = null;
			addBtn.disabled = true;
			var users = (data && data.users) || [];
			var groups = (data && data.groups) || [];
			if (!users.length && !groups.length) {
				results.innerHTML = '<p class="rc-muted">' + esc(t('share.noResults')) + '</p>';
				return;
			}
			var html = '';
			if (users.length) {
				html += '<p class="rc-share__group">' + esc(t('share.users')) + '</p>';
				html += users.map(function (user) {
					return '<button type="button" class="rc-share-hit" data-kind="user" data-target="' + esc(user.uid) + '">' +
						icon('user', 16) + '<span>' + esc(user.name || user.uid) + '</span>' +
						'<span class="rc-share-hit__id">' + esc(user.uid) + '</span></button>';
				}).join('');
			}
			if (groups.length) {
				html += '<p class="rc-share__group">' + esc(t('share.groups')) + '</p>';
				html += groups.map(function (group) {
					return '<button type="button" class="rc-share-hit" data-kind="group" data-target="' + esc(group.gid) + '">' +
						icon('group', 16) + '<span>' + esc(group.name || group.gid) + '</span></button>';
				}).join('');
			}
			results.innerHTML = html;
			Array.prototype.forEach.call(results.querySelectorAll('[data-target]'), function (button) {
				button.addEventListener('click', function () {
					Array.prototype.forEach.call(results.querySelectorAll('.is-chosen'), function (other) {
						other.classList.remove('is-chosen');
						other.setAttribute('aria-pressed', 'false');
					});
					button.classList.add('is-chosen');
					button.setAttribute('aria-pressed', 'true');
					chosen = {
						kind: button.getAttribute('data-kind'),
						target: button.getAttribute('data-target')
					};
					addBtn.disabled = false;
				});
			});
		}

		input.addEventListener('input', function () {
			var query = input.value.trim();
			window.clearTimeout(timer);
			if (!query) {
				results.innerHTML = '';
				chosen = null;
				addBtn.disabled = true;
				return;
			}
			timer = window.setTimeout(function () {
				var mine = ++searching;
				results.innerHTML = '<p class="rc-muted">' + esc(t('share.searching')) + '</p>';
				RC.api.get('/api/share-targets?q=' + encodeURIComponent(query), { silent: true }).then(function (data) {
					if (mine !== searching) {
						return;
					}
					paintResults(data);
				}).catch(function () {
					if (mine === searching) {
						results.innerHTML = '<p class="rc-muted">' + esc(t('share.noResults')) + '</p>';
					}
				});
			}, 260);
		});

		addBtn.addEventListener('click', function () {
			if (!chosen) {
				return;
			}
			addBtn.disabled = true;
			RC.api.post('/api/decks/' + id + '/shares', {
				kind: chosen.kind,
				target: chosen.target,
				role: role.value
			}).then(function () {
				RC.toast(t('share.added'), 'success');
				chosen = null;
				input.value = '';
				results.innerHTML = '';
				loadShares();
			}).catch(function (err) {
				addBtn.disabled = false;
				RC.toast((err && err.message) || t('share.error'), 'error');
			});
		});

		loadShares();
		window.setTimeout(function () { input.focus(); }, 60);
		return modal;
	}


	/* ---------------------------------------------------------------- boot */

	/** If the screen stayed empty, say why and offer a clean restart (service worker + caches). */
	function rescue(root) {
		var main = document.getElementById('rc-main');
		if (main && main.children.length > 0 && root.querySelector('.rc-shell')) { return; }
		var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'de';
		var tx = { de: ['Recall konnte nicht geladen werden', 'Neu laden', 'Cache leeren und neu laden'], en: ['Recall could not load', 'Reload', 'Clear cache and reload'], it: ['Recall non si è caricato', 'Ricarica', 'Svuota la cache e ricarica'] }[l] || ['Recall', 'Reload', 'Clear cache'];
		var errs = (window.__rcErrors || []).slice(0, 6).map(function (e) { return esc(e); }).join('<br>');
		root.innerHTML = '<div style="max-width:30em;margin:12vh auto;padding:20px;text-align:center;font:16px system-ui,sans-serif">' +
			'<div style="font-size:54px">🛟</div><h2>' + esc(tx[0]) + '</h2>' +
			(errs ? '<p style="font:12px monospace;opacity:.7;text-align:left;word-break:break-all">' + errs + '</p>' : '') +
			'<p><button id="rc-rescue-r" style="padding:12px 20px;border-radius:12px;border:0;background:#0d9488;color:#fff;font-weight:700">' + esc(tx[1]) + '</button> ' +
			'<button id="rc-rescue-c" style="padding:12px 20px;border-radius:12px;border:2px solid #0d9488;background:transparent;color:inherit;font-weight:700">' + esc(tx[2]) + '</button></p></div>';
		document.getElementById('rc-rescue-r').addEventListener('click', function () { window.location.reload(); });
		document.getElementById('rc-rescue-c').addEventListener('click', function () {
			var jobs = [];
			try { if (navigator.serviceWorker) { jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); })); } } catch (e) { /* ignore */ }
			try { if (window.caches) { jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); })); } } catch (e) { /* ignore */ }
			Promise.all(jobs).then(function () { window.location.reload(); }, function () { window.location.reload(); });
		});
	}

	function boot() {
		var root = document.getElementById('rc-root');
		if (!root) {
			return;
		}
		try {
			RC.i18n.init({ lang: root.dataset.lang || RC.config.lang || '' });
			state.user = root.dataset.user || RC.config.user || '';
			RC.theme.init();
			buildShell(root);
		} catch (err) {
			window.__rcErrors.push('boot: ' + (err && err.message));
		}
		window.setTimeout(function () { rescue(root); }, 3500);

		window.addEventListener('hashchange', function () { onRoute(); });
		window.addEventListener('online', function () {
			updateNet();
			RC.toast(t('toast.online'), 'success');
		});
		window.addEventListener('offline', function () {
			updateNet();
			RC.toast(t('toast.offline'), 'warn');
		});

		if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
			var swUrl = (RC.config.apiBase || '') + '/asset/sw.js';
			navigator.serviceWorker.register(swUrl, { scope: (RC.config.apiBase || '') + '/' }).catch(function () {
				/* offline support is optional */
			});
		}

		onRoute({ initial: true });
	}

	RC.go = navigate;

	RC.app = {
		route: onRoute,
		navigate: navigate,
		state: state
	};

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', boot);
	} else {
		boot();
	}
})();
