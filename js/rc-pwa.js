/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — "On your phone" (PWA) section: install state and instructions,
 * offline decks, share link, install banner and the "new version" toast.
 * Public API: RC.pwa.view(main), RC.pwa.mountBanner().
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || !RC.core || RC.pwa) {
		return;
	}
	var esc = RC.esc;
	var DISMISS_KEY = 'rc.pwa.dismissed';
	var DISMISS_DAYS = 14;

	var TT = {
		'title': ['On your phone', 'Auf dem Handy', 'Sul telefono'],
		'sub': ['Install Recall like a real app. Works offline, opens in one tap.', 'Installiere Recall wie eine echte App. Funktioniert offline, öffnet mit einem Tipp.', 'Installa Recall come una vera app. Funziona offline e si apre con un tocco.'],
		'hero.installed': ['You are using the app!', 'Du nutzt die App!', 'Stai usando l’app!'],
		'hero.can': ['Ready to install', 'Bereit zur Installation', 'Pronta da installare'],
		'hero.ios': ['Two taps on your iPhone', 'Zwei Tipps auf deinem iPhone', 'Due tocchi sul tuo iPhone'],
		'hero.manual': ['Add it to your home screen', 'Zum Startbildschirm hinzufügen', 'Aggiungila alla schermata Home'],
		'hero.nosupport': ['Use it in your browser', 'Im Browser nutzen', 'Usala nel browser'],
		'install': ['Install app', 'App installieren', 'Installa l’app'],
		'installed.ok': ['Installed ✓', 'Installiert ✓', 'Installata ✓'],
		'status': ['Status', 'Status', 'Stato'],
		'st.installed': ['Installed and running as an app', 'Installiert, läuft als App', 'Installata, in esecuzione come app'],
		'st.can': ['Can be installed', 'Kann installiert werden', 'Si può installare'],
		'st.manual': ['Install from the browser menu', 'Über das Browser-Menü installieren', 'Installa dal menu del browser'],
		'st.none': ['This browser cannot install apps', 'Dieser Browser kann keine Apps installieren', 'Questo browser non può installare app'],
		'st.sw': ['Offline mode', 'Offline-Modus', 'Modalità offline'],
		'st.sw.on': ['active', 'aktiv', 'attiva'],
		'st.sw.off': ['not available (needs HTTPS)', 'nicht verfügbar (benötigt HTTPS)', 'non disponibile (serve HTTPS)'],
		'how': ['How to install', 'So geht’s', 'Come si installa'],
		'ios.1': ['Open this page in Safari', 'Öffne diese Seite in Safari', 'Apri questa pagina in Safari'],
		'ios.2': ['Tap the Share button', 'Tippe auf „Teilen“', 'Tocca il pulsante Condividi'],
		'ios.3': ['Choose “Add to Home Screen”', 'Wähle „Zum Home-Bildschirm“', 'Scegli «Aggiungi a Home»'],
		'and.1': ['Open this page in Chrome', 'Öffne diese Seite in Chrome', 'Apri questa pagina in Chrome'],
		'and.2': ['Tap the ⋮ menu', 'Tippe auf das ⋮-Menü', 'Tocca il menu ⋮'],
		'and.3': ['Choose “Install app”', 'Wähle „App installieren“', 'Scegli «Installa app»'],
		'share': ['Share with classmates', 'Mit Mitschülern teilen', 'Condividi con i compagni'],
		'share.copy': ['Copy link', 'Link kopieren', 'Copia link'],
		'qr.title': ['QR code for the board', 'QR-Code für die Tafel', 'Codice QR per la lavagna'],
		'qr.sub': ['Students scan it with the phone camera and Recall opens.', 'Schüler scannen ihn mit der Handykamera und Recall öffnet sich.', 'Gli studenti lo inquadrano col telefono e Recall si apre.'],
		'share.send': ['Share…', 'Teilen …', 'Condividi…'],
		'copied': ['Link copied!', 'Link kopiert!', 'Link copiato!'],
		'off.title': ['Offline decks', 'Offline-Decks', 'Mazzi offline'],
		'off.sub': ['Download your decks to learn on the train, in class or without data.', 'Lade deine Decks herunter und lerne im Zug, in der Schule oder ohne Datenvolumen.', 'Scarica i mazzi per studiare in treno, a scuola o senza dati.'],
		'off.btn': ['Download decks for offline', 'Decks für offline laden', 'Scarica i mazzi per offline'],
		'off.busy': ['Downloading…', 'Lade herunter …', 'Download in corso…'],
		'off.done': ['{n} decks ready offline', '{n} Decks offline bereit', '{n} mazzi pronti offline'],
		'off.none': ['No decks available offline yet', 'Noch keine Decks offline verfügbar', 'Nessun mazzo ancora offline'],
		'off.fail': ['Download failed. Check your connection.', 'Download fehlgeschlagen. Prüfe deine Verbindung.', 'Download non riuscito. Controlla la connessione.'],
		'off.queue': ['{n} answers waiting to sync', '{n} Antworten warten auf die Synchronisierung', '{n} risposte in attesa di sincronizzazione'],
		'off.storage': ['Storage used: {used} of {quota}', 'Speicher belegt: {used} von {quota}', 'Spazio usato: {used} su {quota}'],
		'notif': ['Daily reminder', 'Tägliche Erinnerung', 'Promemoria giornaliero'],
		'notif.sub': ['Choose when Recall reminds you to study.', 'Lege fest, wann Recall dich ans Lernen erinnert.', 'Scegli quando Recall ti ricorda di studiare.'],
		'notif.btn': ['Open settings', 'Einstellungen öffnen', 'Apri impostazioni'],
		'perks': ['Why install?', 'Warum installieren?', 'Perché installarla?'],
		'perk.1': ['Opens in one tap, full screen', 'Öffnet mit einem Tipp im Vollbild', 'Si apre con un tocco a schermo intero'],
		'perk.2': ['Learn offline, sync later', 'Offline lernen, später synchronisieren', 'Studia offline, sincronizza dopo'],
		'perk.3': ['Swipe cards, read aloud, type answers', 'Karten wischen, vorlesen, Antworten tippen', 'Scorri le carte, ascolto, risposte scritte'],
		'perk.4': ['Streaks and reminders keep you going', 'Serien und Erinnerungen halten dich dran', 'Serie e promemoria ti tengono motivato'],
		'banner.t': ['Install Recall', 'Recall installieren', 'Installa Recall'],
		'banner.s': ['Learn anywhere, even offline.', 'Überall lernen, auch offline.', 'Studia ovunque, anche offline.'],
		'banner.how': ['How', 'Wie', 'Come'],
		'banner.no': ['Close', 'Schließen', 'Chiudi'],
		'update': ['A new version of Recall is ready.', 'Eine neue Version von Recall ist bereit.', 'È pronta una nuova versione di Recall.'],
		'update.btn': ['Update', 'Aktualisieren', 'Aggiorna']
	};

	function li() {
		var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'en';
		return l === 'de' ? 1 : l === 'it' ? 2 : 0;
	}
	function pt(key, vars) {
		var row = TT[key];
		var s = row ? (row[li()] || row[0]) : key;
		if (vars) { Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); }); }
		return s;
	}

	/* ---------------------------------------------------------- platform */

	var ua = navigator.userAgent || '';
	var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
	var isAndroid = /Android/i.test(ua);
	var deferred = null;

	function isStandalone() {
		try {
			return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
		} catch (e) { return false; }
	}
	var swOk = 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost');

	window.addEventListener('beforeinstallprompt', function (e) {
		e.preventDefault();
		deferred = e;
		document.dispatchEvent(new CustomEvent('rc-pwa-state'));
	});
	window.addEventListener('appinstalled', function () {
		deferred = null;
		try { window.localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) { /* ignore */ }
		document.dispatchEvent(new CustomEvent('rc-pwa-state'));
		if (RC.toast) { RC.toast(pt('installed.ok'), 'success'); }
		if (RC.fun) { RC.fun.confetti({ count: 120 }); RC.fun.sound('win'); }
	});

	function mode() {
		if (isStandalone()) { return 'installed'; }
		if (deferred) { return 'can'; }
		if (isIOS) { return 'ios'; }
		if (isAndroid || /Chrome|Edg/.test(ua)) { return 'manual'; }
		return 'none';
	}

	function install() {
		if (!deferred) { return Promise.resolve(false); }
		var p = deferred;
		deferred = null;
		p.prompt();
		return p.userChoice.then(function (c) {
			document.dispatchEvent(new CustomEvent('rc-pwa-state'));
			return c && c.outcome === 'accepted';
		}).catch(function () { return false; });
	}

	function appUrl() {
		return location.origin + location.pathname;
	}

	/* ---------------------------------------------------- service worker */

	function swMessage(msg) {
		return new Promise(function (resolve) {
			if (!swOk) { resolve(null); return; }
			navigator.serviceWorker.ready.then(function (reg) {
				var target = navigator.serviceWorker.controller || reg.active;
				if (!target) { resolve(null); return; }
				var ch = new MessageChannel();
				var timer = window.setTimeout(function () { resolve(null); }, 20000);
				ch.port1.onmessage = function (e) { window.clearTimeout(timer); resolve(e.data); };
				target.postMessage(msg, [ch.port2]);
			}).catch(function () { resolve(null); });
		});
	}

	function fmtBytes(n) { return RC.bytes ? RC.bytes(n) : Math.round(n / 1048576) + ' MB'; }

	function downloadAll(onProgress) {
		return RC.api.get('/api/decks').then(function (d) {
			var decks = Array.isArray(d) ? d : (d && d.decks) || [];
			var base = (RC.config.apiBase || '') + '/api';
			var urls = [base + '/decks', base + '/stats', base + '/settings'];
			decks.forEach(function (deck) {
				var id = Number(deck.id);
				urls.push(base + '/decks/' + id, base + '/decks/' + id + '/cards', base + '/decks/' + id + '/stats');
			});
			if (onProgress) { onProgress(0, decks.length); }
			return swMessage({ type: 'precache', urls: urls }).then(function (res) {
				if (onProgress) { onProgress(decks.length, decks.length); }
				return { decks: decks.length, res: res };
			});
		});
	}

	/* ------------------------------------------------------------- view */

	function step(n, text, art) {
		return '<li class="rc-pwa-step"><span class="rc-pwa-step__n">' + n + '</span><span class="rc-pwa-step__t">' + esc(text) + '</span><span class="rc-pwa-step__art" aria-hidden="true">' + art + '</span></li>';
	}
	var SHARE_SVG = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
	var PLUS_SVG = '<svg viewBox="0 0 24 24" width="26" height="26"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
	var PHONE_SVG = '<svg viewBox="0 0 24 24" width="26" height="26"><rect x="7" y="2.5" width="10" height="19" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 18.5h2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

	function stepsHtml() {
		if (isIOS) {
			return '<ol class="rc-pwa-steps">' + step(1, pt('ios.1'), '🧭') + step(2, pt('ios.2'), SHARE_SVG) + step(3, pt('ios.3'), PLUS_SVG) + '</ol>';
		}
		return '<ol class="rc-pwa-steps">' + step(1, pt('and.1'), '🌐') + step(2, pt('and.2'), '<b class="rc-pwa-dots">⋮</b>') + step(3, pt('and.3'), PHONE_SVG) + '</ol>';
	}

	function view(main) {
		main.removeAttribute('aria-busy');
		var mascot = RC.fun ? RC.fun.mascot('cheer', 118) : '';
		var m = mode();
		var canShare = !!navigator.share;
		main.innerHTML =
			'<section class="rc-pwa">' +
			'<div class="rc-pwa-hero"><div class="rc-pwa-hero__mascot">' + mascot + '</div><div class="rc-pwa-hero__text">' +
			'<p class="rc-eyebrow">📱 Recall</p><h1 class="rc-h1">' + esc(pt('title')) + '</h1>' +
			'<p class="rc-sub">' + esc(pt('sub')) + '</p>' +
			'<div class="rc-pwa-hero__cta" id="rc-pwa-cta"></div></div></div>' +

			'<div class="rc-pwa-grid">' +
			'<article class="rc-pwa-card" id="rc-pwa-install"></article>' +
			'<article class="rc-pwa-card"><h2>' + esc(pt('perks')) + '</h2><ul class="rc-pwa-perks">' +
			['⚡', '📴', '👆', '🔥'].map(function (e, i) { return '<li><span>' + e + '</span>' + esc(pt('perk.' + (i + 1))) + '</li>'; }).join('') + '</ul></article>' +

			'<article class="rc-pwa-card"><h2>' + esc(pt('off.title')) + '</h2><p class="rc-muted">' + esc(pt('off.sub')) + '</p>' +
			'<p class="rc-pwa-meter" id="rc-pwa-off">…</p><div class="rc-pwa-bar" hidden><i></i></div>' +
			'<button type="button" class="rc-btn rc-btn--primary rc-btn--lg" id="rc-pwa-dl"' + (swOk ? '' : ' disabled') + '>⬇️ ' + esc(pt('off.btn')) + '</button>' +
			'<p class="rc-muted rc-pwa-small" id="rc-pwa-store"></p></article>' +

			'<article class="rc-pwa-card"><h2>' + esc(pt('share')) + '</h2>' +
			'<div class="rc-pwa-link"><input readonly class="rc-input" id="rc-pwa-url" value="' + esc(appUrl()) + '" aria-label="URL"></div>' +
			'<div class="rc-pwa-row"><button type="button" class="rc-btn rc-btn--lg" id="rc-pwa-copy">🔗 ' + esc(pt('share.copy')) + '</button>' +
			(canShare ? '<button type="button" class="rc-btn rc-btn--lg" id="rc-pwa-share">📤 ' + esc(pt('share.send')) + '</button>' : '') + '</div></article>' +

			'<article class="rc-pwa-card rc-pwa-card--qr"><h2>📷 ' + esc(pt('qr.title')) + '</h2><div id="rc-pwa-qr"></div></article>' +

			'<article class="rc-pwa-card"><h2>🔔 ' + esc(pt('notif')) + '</h2><p class="rc-muted">' + esc(pt('notif.sub')) + '</p>' +
			'<a class="rc-btn rc-btn--lg" href="#/settings">' + esc(pt('notif.btn')) + '</a></article>' +
			'</div></section>';

		var installBox = main.querySelector('#rc-pwa-install');
		var cta = main.querySelector('#rc-pwa-cta');
		function paintInstall() {
			if (!installBox.isConnected) { document.removeEventListener('rc-pwa-state', paintInstall); return; }
			var st = mode();
			var label = { installed: 'st.installed', can: 'st.can', ios: 'st.can', manual: 'st.manual', none: 'st.none' }[st];
			var hero = { installed: 'hero.installed', can: 'hero.can', ios: 'hero.ios', manual: 'hero.manual', none: 'hero.nosupport' }[st];
			installBox.innerHTML = '<h2>' + esc(pt('status')) + '</h2>' +
				'<p class="rc-pwa-state rc-pwa-state--' + st + '"><span class="rc-pwa-dot"></span>' + esc(pt(label)) + '</p>' +
				'<p class="rc-pwa-state__sw">' + esc(pt('st.sw')) + ': <b>' + esc(swOk ? pt('st.sw.on') : pt('st.sw.off')) + '</b></p>' +
				(st === 'installed' || st === 'none' ? '' : '<h3>' + esc(pt('how')) + '</h3>' + stepsHtml());
			cta.innerHTML = '<span class="rc-chipfun">' + esc(pt(hero)) + '</span>' +
				(st === 'can' ? '<button type="button" class="rc-btn rc-btn--primary rc-btn--lg rc-btn--glow" id="rc-pwa-do">📲 ' + esc(pt('install')) + '</button>' : '');
			var go = cta.querySelector('#rc-pwa-do');
			if (go) { go.addEventListener('click', function () { install().then(function (ok) { if (ok && RC.fun) { RC.fun.confetti({ count: 100 }); } }); }); }
		}
		paintInstall();
		document.addEventListener('rc-pwa-state', paintInstall);

		/* offline status */
		var off = main.querySelector('#rc-pwa-off');
		var store = main.querySelector('#rc-pwa-store');
		function paintOffline() {
			swMessage({ type: 'status' }).then(function (s) {
				if (!off.isConnected) { return; }
				var n = s ? s.decksOffline : 0;
				off.textContent = n ? '✅ ' + pt('off.done', { n: n }) : pt('off.none');
			});
			var parts = [];
			var q = RC.queueCount ? RC.queueCount() : Promise.resolve(0);
			Promise.resolve(q).then(function (c) {
				if (c) { parts.push('⏳ ' + pt('off.queue', { n: c })); }
				if (navigator.storage && navigator.storage.estimate) {
					return navigator.storage.estimate().then(function (e) { if (e && e.quota) { parts.push(pt('off.storage', { used: fmtBytes(e.usage || 0), quota: fmtBytes(e.quota) })); } });
				}
			}).catch(function () { /* ignore */ }).then(function () { if (store.isConnected) { store.textContent = parts.join(' · '); } });
		}
		paintOffline();
		var dl = main.querySelector('#rc-pwa-dl');
		var bar = main.querySelector('.rc-pwa-bar');
		dl.addEventListener('click', function () {
			dl.disabled = true;
			dl.textContent = pt('off.busy');
			bar.hidden = false;
			bar.firstChild.style.width = '15%';
			downloadAll(function (i, n) { bar.firstChild.style.width = Math.max(15, n ? i / n * 100 : 100) + '%'; }).then(function (r) {
				if (RC.toast) { RC.toast(pt('off.done', { n: r.decks }), 'success'); }
				if (RC.fun) { RC.fun.sound('good'); }
			}).catch(function () {
				if (RC.toast) { RC.toast(pt('off.fail'), 'error'); }
			}).then(function () {
				dl.disabled = false; dl.textContent = '⬇️ ' + pt('off.btn'); bar.hidden = true; paintOffline();
			});
		});

		/* QR code of the app link (offline generator, needs rc-qr.js) */
		var qrHost = main.querySelector('#rc-pwa-qr');
		if (qrHost && RC.qr) {
			qrHost.appendChild(RC.qr.card(appUrl(), { title: 'Recall', subtitle: pt('qr.sub'), filename: 'recall-app-qr.png' }));
		} else if (qrHost) {
			qrHost.closest('.rc-pwa-card').hidden = true;
		}

		/* share */
		var url = main.querySelector('#rc-pwa-url');
		main.querySelector('#rc-pwa-copy').addEventListener('click', function () {
			var done = function () { if (RC.toast) { RC.toast(pt('copied'), 'success'); } };
			if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url.value).then(done, function () { url.select(); document.execCommand('copy'); done(); }); }
			else { url.select(); try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ } }
		});
		var sh = main.querySelector('#rc-pwa-share');
		if (sh) { sh.addEventListener('click', function () { navigator.share({ title: 'Recall', text: pt('banner.s'), url: url.value }).catch(function () { /* cancelled */ }); }); }
		void m;
	}

	/* ------------------------------------------------- banner + updates */

	function dismissedRecently() {
		try {
			var t = Number(window.localStorage.getItem(DISMISS_KEY) || 0);
			return t && Date.now() - t < DISMISS_DAYS * 86400000;
		} catch (e) { return false; }
	}
	function isPhone() {
		return (window.matchMedia && window.matchMedia('(max-width: 820px)').matches) && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
	}

	var bannerEl = null;
	function removeBanner() { if (bannerEl && bannerEl.parentNode) { bannerEl.parentNode.removeChild(bannerEl); } bannerEl = null; }
	function bannerVisible() {
		return !isStandalone() && isPhone() && !dismissedRecently() && !/^#\/app/.test(location.hash) && !/^#\/(review|play)\//.test(location.hash);
	}
	function paintBanner() {
		if (!bannerVisible()) { removeBanner(); return; }
		if (bannerEl) { return; }
		var b = document.createElement('div');
		b.className = 'rc-pwabanner';
		b.setAttribute('role', 'region');
		b.setAttribute('aria-label', pt('banner.t'));
		b.innerHTML = '<span class="rc-pwabanner__ico">' + (RC.fun ? RC.fun.mascot('happy', 44) : '📲') + '</span>' +
			'<span class="rc-pwabanner__txt"><b>' + esc(pt('banner.t')) + '</b><small>' + esc(pt('banner.s')) + '</small></span>' +
			'<button type="button" class="rc-btn rc-btn--primary" data-go>' + esc(deferred ? pt('install') : pt('banner.how')) + '</button>' +
			'<button type="button" class="rc-pwabanner__x" data-x aria-label="' + esc(pt('banner.no')) + '">✕</button>';
		document.body.appendChild(b);
		bannerEl = b;
		b.querySelector('[data-go]').addEventListener('click', function () {
			if (deferred) { install().then(removeBanner); } else { removeBanner(); window.location.hash = '#/app'; }
		});
		b.querySelector('[data-x]').addEventListener('click', function () {
			try { window.localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) { /* ignore */ }
			removeBanner();
		});
	}

	function watchUpdates() {
		if (!swOk) { return; }
		var shown = false;
		var reloading = false;
		function offer(worker) {
			if (shown || !worker) { return; }
			shown = true;
			if (!RC.toast) { return; }
			RC.toast(pt('update'), 'info', { timeout: 0 });
			var host = document.getElementById('rc-toasts');
			var last = host && host.lastElementChild;
			if (last) {
				var btn = document.createElement('button');
				btn.type = 'button'; btn.className = 'rc-btn rc-btn--sm rc-btn--primary'; btn.textContent = pt('update.btn');
				btn.addEventListener('click', function () { worker.postMessage({ type: 'skipWaiting' }); });
				last.appendChild(btn);
			}
		}
		navigator.serviceWorker.getRegistration().then(function (reg) {
			if (!reg) { return; }
			if (reg.waiting && navigator.serviceWorker.controller) { offer(reg.waiting); }
			reg.addEventListener('updatefound', function () {
				var w = reg.installing;
				if (!w) { return; }
				w.addEventListener('statechange', function () {
					if (w.state === 'installed' && navigator.serviceWorker.controller) { offer(w); }
				});
			});
			window.setInterval(function () { reg.update().catch(function () { /* offline */ }); }, 3600000);
		}).catch(function () { /* ignore */ });
		navigator.serviceWorker.addEventListener('controllerchange', function () {
			if (reloading || !shown) { return; }
			reloading = true;
			window.location.reload();
		});
	}

	function mountBanner() {
		paintBanner();
		window.addEventListener('hashchange', paintBanner);
		document.addEventListener('rc-pwa-state', paintBanner);
		watchUpdates();
	}

	RC.pwa = { view: view, mountBanner: mountBanner, install: install, mode: mode, download: downloadAll };
})();
