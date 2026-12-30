/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — core utilities: config, HTTP, markdown, toasts, modals, UI states.
 * Plain ES2020, no build step. Everything hangs off window.RC.
 */
(function () {
	'use strict';

	var RC = (window.RC = window.RC || {});
	if (RC.core) {
		return;
	}

	var t = function (key, vars) {
		return RC.t ? RC.t(key, vars) : key;
	};

	/* ---------------------------------------------------------------- config */

	var rootEl = document.getElementById('rc-root');
	var dataset = rootEl ? rootEl.dataset : {};
	var incoming = window.RC_CONFIG && typeof window.RC_CONFIG === 'object' ? window.RC_CONFIG : {};

	function tokenFromPage() {
		try {
			var meta = document.querySelector('head meta[name="requesttoken"]');
			return meta ? meta.getAttribute('content') || '' : '';
		} catch (e) {
			return '';
		}
	}

	var config = {
		apiBase: String(incoming.apiBase || dataset.apiBase || '').replace(/\/+$/, ''),
		requestToken: String(incoming.requestToken || incoming.requesttoken || dataset.requestToken || tokenFromPage() || ''),
		user: String(incoming.user || incoming.userId || dataset.user || ''),
		lang: String(incoming.lang || dataset.lang || ''),
		home: String(incoming.home || dataset.home || '')
	};
	RC.config = config;

	/* Shared computers: when another account opens Recall in this browser, forget what the previous one left
	 * behind (cached decks, unsent offline answers, local XP), so nothing leaks or lands on the wrong account. */
	(function guardAccountSwitch() {
		if (!config.user) { return; }
		try {
			var last = window.localStorage.getItem('rc.user');
			if (last !== null && last !== config.user) {
				window.localStorage.removeItem('rc.fun.v1');
				window.localStorage.removeItem('rc.blank.v1');
				if (window.indexedDB) { window.indexedDB.deleteDatabase('recall'); }
				if (window.caches) {
					window.caches.keys().then(function (keys) {
						keys.forEach(function (k) { if (k.indexOf('recall-') === 0) { window.caches.delete(k); } });
					});
				}
			}
			window.localStorage.setItem('rc.user', config.user);
		} catch (e) { /* storage blocked: nothing to protect */ }
	})();

	function apiUrl(path) {
		var p = String(path || '');
		if (/^https?:/i.test(p)) {
			return p;
		}
		if (p.charAt(0) !== '/') {
			p = '/' + p;
		}
		return (config.apiBase || '') + p;
	}

	/* ------------------------------------------------------------- escaping */

	function esc(value) {
		return String(value === undefined || value === null ? '' : value)
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;')
			.replace(/'/g, '&#39;');
	}

	/**
	 * Minimal, inline-only Markdown: bold, italic, `code`, line breaks.
	 * Input is escaped first, so the output is safe to inject.
	 */
	function md(text) {
		var src = esc(text);
		var codes = [];
		src = src.replace(/`([^`\n]+)`/g, function (match, inner) {
			codes.push('<code>' + inner + '</code>');
			return '\u0000' + (codes.length - 1) + '\u0000';
		});
		src = src.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
		src = src.replace(/__([^_\n]+)__/g, '<strong>$1</strong>');
		src = src.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
		src = src.replace(/(^|[^_\w])_([^_\n]+)_(?!\w)/g, '$1<em>$2</em>');
		src = src.replace(/\u0000(\d+)\u0000/g, function (match, index) {
			return codes[Number(index)] || '';
		});
		src = src.replace(/\r\n/g, '\n').replace(/\n/g, '<br>');
		return src;
	}

	/* ------------------------------------------------------------- elements */

	/* SVG needs its own namespace: an HTML-namespaced <svg>/<rect> draws nothing (heatmap, forecast bars). */
	var SVG_TAGS = { svg: 1, g: 1, rect: 1, circle: 1, line: 1, path: 1, text: 1, title: 1, polyline: 1, polygon: 1, ellipse: 1 };
	function el(tag, attrs, children) {
		var isSvg = SVG_TAGS[tag] === 1;
		var node = isSvg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
		if (attrs) {
			for (var key in attrs) {
				if (!Object.prototype.hasOwnProperty.call(attrs, key)) {
					continue;
				}
				var value = attrs[key];
				if (value === undefined || value === null || value === false) {
					continue;
				}
				if (key === 'className' || key === 'class') {
					if (isSvg) { node.setAttribute('class', value); } else { node.className = value; }
				} else if (key === 'text') {
					node.textContent = value;
				} else if (key === 'html') {
					node.innerHTML = value;
				} else if (key === 'style' && value && typeof value === 'object') {
					for (var s in value) {
						if (Object.prototype.hasOwnProperty.call(value, s)) {
							node.style[s] = value[s];
						}
					}
				} else if (key === 'dataset') {
					for (var d in value) {
						if (Object.prototype.hasOwnProperty.call(value, d)) {
							node.dataset[d] = value[d];
						}
					}
				} else if (key.slice(0, 2) === 'on' && typeof value === 'function') {
					node.addEventListener(key.slice(2).toLowerCase(), value);
				} else if (key === 'checked' || key === 'disabled' || key === 'hidden' || key === 'selected') {
					node[key] = Boolean(value);
				} else {
					node.setAttribute(key, value === true ? '' : value);
				}
			}
		}
		if (children) {
			(Array.isArray(children) ? children : [children]).forEach(function (child) {
				if (child === null || child === undefined) {
					return;
				}
				node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
			});
		}
		return node;
	}

	/* ----------------------------------------------------------------- icon */

	var ICONS = {
		blank: '<path d="M6 3h8l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h5"/><path d="M9 17c2-3 3 1 6-3"/>',
		twins: '<circle cx="8.5" cy="12" r="6"/><circle cx="15.5" cy="12" r="6"/>',
		lens: '<path d="M3 5h11"/><path d="M3 10h5"/><path d="M3 15h4"/><path d="M3 20h9"/><circle cx="15" cy="13" r="5"/><path d="m19 17 3 3"/>',
		dial: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4"/><path d="M19 5l-3 3"/><path d="M22 12h-3"/><path d="M17 17l-1.5-1.5"/><path d="M12 22v-5"/><path d="M5 19l3-3"/><path d="M2 12h5"/><path d="M6.5 6.5 8.5 8.5"/>',
		leaf: '<path d="M12 21v-9"/><path d="M12 14C12 9 8.5 6 3 6c0 5 3.5 8 9 8Z"/><path d="M12 11c0-4.5 3-7.5 9-8 0 5.5-3.5 8.5-9 8Z"/>',
		layers: '<path d="M12 3 21 8l-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>',
		cards: '<rect x="3" y="6" width="12" height="15" rx="2"/><path d="M8 3h10a3 3 0 0 1 3 3v10"/>',
		stats: '<path d="M4 20V11"/><path d="M10 20V5"/><path d="M16 20v-6"/><path d="M22 20H2"/>',
		settings: '<path d="M4 7h8"/><path d="M16 7h4"/><path d="M4 17h4"/><path d="M12 17h8"/><circle cx="14" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
		upload: '<path d="M12 15V4"/><path d="m8 8 4-4 4 4"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
		download: '<path d="M12 4v11"/><path d="m8 11 4 4 4-4"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
		plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
		search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4.2-4.2"/>',
		share: '<circle cx="6" cy="12" r="2.4"/><circle cx="18" cy="6" r="2.4"/><circle cx="18" cy="18" r="2.4"/><path d="m8.2 10.9 7.6-3.7"/><path d="m8.2 13.1 7.6 3.7"/>',
		edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.6 6.4 4 4"/>',
		trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="m6 7 1 13h10l1-13"/><path d="M10 11v5"/><path d="M14 11v5"/>',
		back: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
		users: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.6a3 3 0 0 1 0 5.4"/><path d="M17.6 14.2A6 6 0 0 1 21 20"/>',
		printer: '<path d="M7 8V3h10v5"/><rect x="4" y="8" width="16" height="8" rx="2"/><path d="M7 16h10v5H7z"/>',
		close: '<path d="m6 6 12 12"/><path d="M18 6 6 18"/>',
		check: '<path d="m4 12 5 5L20 6"/>',
		warning: '<path d="M12 3 2 20h20L12 3Z"/><path d="M12 9v5"/><path d="M12 17.4h.01"/>',
		clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
		refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/>',
		user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
		group: '<circle cx="8" cy="9" r="2.6"/><circle cx="17" cy="10" r="2.2"/><path d="M2.5 19a5.5 5.5 0 0 1 11 0"/><path d="M14 19a4.5 4.5 0 0 1 7.5-3.3"/>',
		book: '<path d="M4 5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-2V5Z"/><path d="M4 17h15"/>',
		external: '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/>',
		info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.6h.01"/>',
		offline: '<path d="M3 3l18 18"/><path d="M8.5 8.7A8 8 0 0 0 4 10"/><path d="M12 6a12 12 0 0 1 8 3"/><path d="M12 12a6 6 0 0 0-3 1"/><path d="M12 18h.01"/>',
		arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
		spark: '<path d="M12 3v4"/><path d="M12 17v4"/><path d="M3 12h4"/><path d="M17 12h4"/><path d="m6 6 2.5 2.5"/><path d="m15.5 15.5 2.5 2.5"/><path d="m18 6-2.5 2.5"/><path d="m8.5 15.5-2.5 2.5"/>'
	};

	function icon(name, size, cls) {
		var path = ICONS[name] || ICONS.info;
		var px = size || 20;
		return (
			'<svg class="rc-icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="' + px + '" height="' + px +
			'" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
			path +
			'</svg>'
		);
	}

	/* ---------------------------------------------------------------- rings */

	var RING_C = 2 * Math.PI * 18;

	function ring(value) {
		var pct = Math.max(0, Math.min(1, Number(value) || 0));
		var offset = RING_C * (1 - pct);
		var label = t('a11y.mastery', { percent: Math.round(pct * 100) });
		return (
			'<svg class="rc-ring" viewBox="0 0 44 44" role="img" aria-label="' + esc(label) + '">' +
			'<circle class="rc-ring__track" cx="22" cy="22" r="18" fill="none" stroke-width="3.5"/>' +
			'<circle class="rc-ring__value" cx="22" cy="22" r="18" fill="none" stroke-width="3.5" stroke-linecap="round" ' +
			'transform="rotate(-90 22 22)" stroke-dasharray="' + RING_C.toFixed(2) + '" ' +
			'stroke-dashoffset="' + offset.toFixed(2) + '" data-ring-offset="' + offset.toFixed(2) + '"/>' +
			'</svg>'
		);
	}

	function reducedMotion() {
		try {
			return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		} catch (e) {
			return false;
		}
	}

	function animateRings(scope) {
		var host = scope || document;
		var rings = host.querySelectorAll ? host.querySelectorAll('.rc-ring__value') : [];
		Array.prototype.forEach.call(rings, function (circle) {
			if (circle.dataset.ringDone === '1') {
				return;
			}
			var target = circle.dataset.ringOffset;
			circle.dataset.ringDone = '1';
			if (reducedMotion()) {
				circle.style.strokeDashoffset = target;
				return;
			}
			circle.style.strokeDashoffset = RING_C.toFixed(2);
			window.requestAnimationFrame(function () {
				window.requestAnimationFrame(function () {
					circle.style.strokeDashoffset = target;
				});
			});
		});
	}

	/* ------------------------------------------------------------------ HTTP */

	function ApiError(status, code, message, data) {
		this.name = 'ApiError';
		this.status = Number(status) || 0;
		this.code = code || 'error';
		this.message = message || this.code;
		this.data = data || null;
	}
	ApiError.prototype = Object.create(Error.prototype);
	ApiError.prototype.constructor = ApiError;

	function statusToast(status) {
		if (status === 401) {
			toast(t('toast.unauthorized'), 'error', { timeout: 9000 });
		} else if (status === 403) {
			toast(t('toast.forbidden'), 'error');
		} else if (status === 404) {
			toast(t('toast.notFound'), 'error');
		} else if (status >= 500) {
			toast(t('toast.server'), 'error');
		}
	}

	/**
	 * RC.h(tag, attrs, ...children) — variadic helper over RC.el.
	 * rc-charts.js / rc-import.js call RC.h('div', attrs, childA, childB);
	 * RC.el takes a single `children` arg, so we wrap the variadic tail here.
	 */
	function h(tag, attrs) {
		var children = Array.prototype.slice.call(arguments, 2);
		return el(tag, attrs, children.length ? children : undefined);
	}
	RC.h = h;

	/**
	 * RC.api(method, path, body, opts)
	 * - adds the Nextcloud requesttoken on POST/PUT/DELETE
	 * - JSON in, JSON out, AbortController with a 25 s guard
	 * - 401/403/404/5xx produce a toast unless opts.silent is set
	 */
	/**
	 * Fresh CSRF token from Nextcloud (the one in the page can belong to an older session,
	 * e.g. after logging in again on a phone). Shared by every module through RC.config / OC.
	 */
	var tokenRefresh = null;
	function refreshToken() {
		if (tokenRefresh) { return tokenRefresh; }
		var rootPath = (window.OC && typeof window.OC.getRootPath === 'function') ? window.OC.getRootPath() : '';
		tokenRefresh = fetch(rootPath + '/csrftoken', { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } })
			.then(function (res) { return res.ok ? res.json() : null; })
			.then(function (data) {
				var tok = data && data.token ? String(data.token) : '';
				if (tok) {
					config.requestToken = tok;
					if (window.OC) { window.OC.requestToken = tok; }
					var el = document.getElementById('rc-root');
					if (el) { el.setAttribute('data-request-token', tok); }
				}
				return tok;
			})
			.catch(function () { return ''; })
			.then(function (tok) { window.setTimeout(function () { tokenRefresh = null; }, 5000); return tok; });
		return tokenRefresh;
	}
	RC.refreshToken = refreshToken;

	function api(method, path, body, opts) {
		opts = opts || {};
		var verb = String(method || 'GET').toUpperCase();
		var controller = new AbortController();
		var timedOut = false;
		var timer = window.setTimeout(function () {
			timedOut = true;
			controller.abort();
		}, opts.timeout || 25000);

		if (opts.signal) {
			if (opts.signal.aborted) {
				controller.abort();
			} else {
				opts.signal.addEventListener('abort', function () {
					controller.abort();
				});
			}
		}

		var headers = { Accept: 'application/json' };
		if (config.requestToken) {
			headers.requesttoken = config.requestToken;
		}
		var init = {
			method: verb,
			headers: headers,
			credentials: 'same-origin',
			signal: controller.signal,
			cache: 'no-store'
		};
		if (body !== undefined && body !== null) {
			headers['Content-Type'] = 'application/json';
			init.body = JSON.stringify(body);
		}

		return fetch(apiUrl(path), init)
			.then(function (res) {
				var type = res.headers.get('content-type') || '';
				var parse = res.status === 204
					? Promise.resolve(null)
					: type.indexOf('json') >= 0
						? res.json().catch(function () { return null; })
						: res.text().catch(function () { return null; });

				return parse.then(function (data) {
					if (res.ok) {
						return data;
					}
					var code = data && data.error ? String(data.error) : 'http_' + res.status;
					var message = data && data.message ? String(data.message) : code;
					if (res.status === 412 && !opts._retried && /csrf/i.test(message + ' ' + code)) {
						return refreshToken().then(function () {
							window.clearTimeout(timer);
							return api(method, path, body, Object.assign({}, opts, { _retried: true }));
						});
					}
					if (!opts.silent) {
						statusToast(res.status);
					}
					/* Known server codes become a sentence in the user's language. */
					var friendly = RC.t ? RC.t('err.' + code) : '';
					if (friendly && friendly !== 'err.' + code) { message = friendly; }
					throw new ApiError(res.status, code, message, data);
				});
			})
			.catch(function (err) {
				if (err instanceof ApiError) {
					throw err;
				}
				if (err && err.name === 'AbortError') {
					if (timedOut && !opts.silent) {
						toast(t('toast.timeout'), 'error');
					}
					throw new ApiError(0, 'aborted', 'aborted', null);
				}
				if (!opts.silent) {
					toast(t('toast.network'), 'error');
				}
				throw new ApiError(0, 'network', err && err.message ? err.message : 'network', null);
			})
			.finally(function () {
				window.clearTimeout(timer);
			});
	}

	api.get = function (path, opts) {
		return api('GET', path, null, opts);
	};
	api.post = function (path, body, opts) {
		return api('POST', path, body === undefined ? {} : body, opts);
	};
	api.put = function (path, body, opts) {
		return api('PUT', path, body === undefined ? {} : body, opts);
	};
	api.del = function (path, opts) {
		return api('DELETE', path, null, opts);
	};
	RC.api = api;
	/* Make sure the token matches this session before the first writes (reviews, settings). */
	refreshToken();
	RC.ApiError = ApiError;

	/** Fetch a file through RC.api's token handling and save it. */
	function download(path, fallbackName) {
		var headers = { Accept: 'application/json, text/plain, */*' };
		if (config.requestToken) {
			headers.requesttoken = config.requestToken;
		}
		return fetch(apiUrl(path), { credentials: 'same-origin', headers: headers, cache: 'no-store' })
			.then(function (res) {
				if (!res.ok) {
					statusToast(res.status);
					throw new ApiError(res.status, 'download', 'download', null);
				}
				var disposition = res.headers.get('content-disposition') || '';
				var match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
				var name = match ? decodeURIComponent(match[1]) : fallbackName || 'recall.json';
				return res.blob().then(function (blob) {
					var url = URL.createObjectURL(blob);
					var a = document.createElement('a');
					a.href = url;
					a.download = name;
					a.rel = 'noopener';
					document.body.appendChild(a);
					a.click();
					a.remove();
					window.setTimeout(function () {
						URL.revokeObjectURL(url);
					}, 2000);
					return name;
				});
			})
			.catch(function (err) {
				if (err instanceof ApiError) {
					throw err;
				}
				if (!navigator.onLine) {
					toast(t('toast.offline'), 'error');
				} else {
					toast(t('toast.network'), 'error');
				}
				throw new ApiError(0, 'network', 'network', null);
			});
	}

	/* ---------------------------------------------------------------- toasts */

	function toastHost() {
		var host = document.getElementById('rc-toasts');
		if (!host) {
			host = el('div', { id: 'rc-toasts', className: 'rc-toasts', 'aria-live': 'polite', 'aria-atomic': 'false' });
			(document.getElementById('rc-root') || document.body).appendChild(host);
		}
		return host;
	}

	function toast(message, kind, opts) {
		opts = opts || {};
		var host = toastHost();
		/* The same message twice: keep one and let it pulse instead of stacking copies. */
		var same = Array.prototype.filter.call(host.querySelectorAll('.rc-toast:not(.is-leaving) .rc-toast__text'), function (p) { return p.textContent === String(message); })[0];
		if (same) {
			var box = same.parentNode;
			box.classList.remove('is-bump'); void box.offsetWidth; box.classList.add('is-bump');
			return box;
		}
		var tone = kind || 'info';
		var timeout = opts.timeout === undefined ? (tone === 'error' ? 9000 : 5500) : opts.timeout;
		var node = el('div', { className: 'rc-toast rc-toast--' + tone, role: 'status' });
		var glyph = tone === 'success' ? 'check' : tone === 'error' ? 'warning' : tone === 'warn' ? 'warning' : 'info';
		node.appendChild(el('span', { className: 'rc-toast__icon', html: icon(glyph, 18) }));
		node.appendChild(el('p', { className: 'rc-toast__text', text: String(message) }));
		var close = el('button', {
			type: 'button',
			className: 'rc-toast__close',
			'aria-label': t('common.close'),
			html: icon('close', 16)
		});
		node.appendChild(close);

		var killed = false;
		function dismiss() {
			if (killed) {
				return;
			}
			killed = true;
			window.clearTimeout(timer);
			node.classList.add('is-leaving');
			window.setTimeout(function () {
				node.remove();
			}, reducedMotion() ? 0 : 180);
		}
		close.addEventListener('click', dismiss);

		var timer = timeout ? window.setTimeout(dismiss, timeout) : 0;
		if (timer) {
			node.addEventListener('mouseenter', function () { window.clearTimeout(timer); });
			node.addEventListener('focusin', function () { window.clearTimeout(timer); });
		}
		host.appendChild(node);
		return dismiss;
	}

	function announce(text) {
		var live = document.getElementById('rc-live');
		if (!live) {
			return;
		}
		live.textContent = '';
		window.setTimeout(function () {
			live.textContent = String(text || '');
		}, 40);
	}

	/* ---------------------------------------------------------------- modals */

	var modalSeq = 0;
	var openModals = [];

	function focusable(dialog) {
		return Array.prototype.filter.call(
			dialog.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'),
			function (node) {
				return node.offsetParent !== null || node === document.activeElement;
			}
		);
	}

	function modal(opts) {
		opts = opts || {};
		var host = document.getElementById('rc-modal-root') || document.body;
		var previous = document.activeElement;
		var id = 'rc-modal-' + ++modalSeq;

		var backdrop = el('div', { className: 'rc-backdrop' });
		var dialog = el('div', {
			className: 'rc-modal' + (opts.size ? ' rc-modal--' + opts.size : ''),
			role: 'dialog',
			'aria-modal': 'true',
			'aria-labelledby': id + '-title'
		});

		var head = el('div', { className: 'rc-modal__head' });
		var title = el('h2', { className: 'rc-modal__title', id: id + '-title', text: opts.title || '' });
		var closeBtn = el('button', {
			type: 'button',
			className: 'rc-iconbtn',
			'aria-label': t('common.close'),
			html: icon('close', 20)
		});
		head.appendChild(title);
		head.appendChild(closeBtn);

		var body = el('div', { className: 'rc-modal__body' });
		if (opts.body) {
			if (typeof opts.body === 'string') {
				body.innerHTML = opts.body;
			} else {
				body.appendChild(opts.body);
			}
		}
		var footer = el('div', { className: 'rc-modal__foot' });
		if (opts.footer) {
			if (typeof opts.footer === 'string') {
				footer.innerHTML = opts.footer;
			} else {
				footer.appendChild(opts.footer);
			}
		}

		dialog.appendChild(head);
		dialog.appendChild(body);
		if (footer.childNodes.length) {
			dialog.appendChild(footer);
		}
		backdrop.appendChild(dialog);
		host.appendChild(backdrop);
		document.documentElement.classList.add('rc-lock');
		openModals.push(close);

		var closed = false;
		function close(result) {
			if (closed) {
				return;
			}
			closed = true;
			document.removeEventListener('keydown', onKey);
			backdrop.remove();
			var idx = openModals.indexOf(close);
			if (idx >= 0) {
				openModals.splice(idx, 1);
			}
			if (!openModals.length) {
				document.documentElement.classList.remove('rc-lock');
			}
			if (opts.onClose) {
				opts.onClose(result);
			}
			if (previous && typeof previous.focus === 'function' && document.contains(previous)) {
				previous.focus();
			}
		}

		function onKey(ev) {
			if (ev.key === 'Escape') {
				ev.preventDefault();
				close('escape');
				return;
			}
			if (ev.key !== 'Tab') {
				return;
			}
			var items = focusable(dialog);
			if (!items.length) {
				ev.preventDefault();
				dialog.focus();
				return;
			}
			var first = items[0];
			var last = items[items.length - 1];
			if (ev.shiftKey && document.activeElement === first) {
				ev.preventDefault();
				last.focus();
			} else if (!ev.shiftKey && document.activeElement === last) {
				ev.preventDefault();
				first.focus();
			}
		}

		closeBtn.addEventListener('click', function () { close('close'); });
		backdrop.addEventListener('mousedown', function (ev) {
			if (ev.target === backdrop) {
				close('backdrop');
			}
		});
		document.addEventListener('keydown', onKey);

		window.setTimeout(function () {
			var target = opts.initialFocus && dialog.querySelector(opts.initialFocus);
			if (!target) {
				target = focusable(dialog)[0] || dialog;
			}
			if (target && typeof target.focus === 'function') {
				target.focus();
			}
		}, 30);

		return {
			dialog: dialog,
			body: body,
			footer: footer,
			setTitle: function (text) { title.textContent = text; },
			close: close
		};
	}

	function confirmDialog(opts) {
		opts = opts || {};
		return new Promise(function (resolve) {
			var settled = false;
			function done(value) {
				if (settled) {
					return;
				}
				settled = true;
				resolve(value);
			}
			var cancelBtn = el('button', { type: 'button', className: 'rc-btn rc-btn--ghost', text: opts.cancelLabel || t('common.cancel') });
			var okBtn = el('button', {
				type: 'button',
				className: 'rc-btn ' + (opts.danger ? 'rc-btn--danger' : 'rc-btn--primary'),
				text: opts.confirmLabel || t('common.confirm')
			});
			var wrap = el('div', { className: 'rc-modal__actions' });
			wrap.appendChild(cancelBtn);
			wrap.appendChild(okBtn);
			var body = el('div');
			body.appendChild(el('p', { className: 'rc-modal__text', text: opts.message || '' }));

			var handle = modal({
				title: opts.title || t('common.confirm'),
				body: body,
				footer: wrap,
				initialFocus: opts.danger ? null : '.rc-btn--primary',
				onClose: function () { done(false); }
			});
			if (opts.danger) {
				window.setTimeout(function () { cancelBtn.focus(); }, 60);
			}
			cancelBtn.addEventListener('click', function () { handle.close('cancel'); });
			okBtn.addEventListener('click', function () {
				done(true);
				handle.close('confirm');
			});
		});
	}

	function closeAllModals() {
		openModals.slice().forEach(function (close) { close('route'); });
	}

	/* ------------------------------------------------------------------- UI */

	function skeletonBlock(extra) {
		return '<span class="rc-skel' + (extra ? ' ' + extra : '') + '"></span>';
	}

	var ui = {
		deckSkeleton: function (count) {
			var n = count || 6;
			var out = '<div class="rc-skel-status" role="status"><span class="rc-sr">' + esc(t('a11y.loading')) + '</span>';
			out += '<div class="rc-deckgrid">';
			for (var i = 0; i < n; i++) {
				out += '<div class="rc-deck rc-deck--skeleton">';
				out += '<div class="rc-skel-line rc-skel-line--sm"></div>';
				out += '<div class="rc-skel-line rc-skel-line--lg"></div>';
				out += '<div class="rc-skel-line"></div>';
				out += '<div class="rc-skel-line rc-skel-line--sm"></div>';
				out += '</div>';
			}
			out += '</div></div>';
			return out;
		},
		detailSkeleton: function () {
			var tiles = '';
			for (var i = 0; i < 4; i++) {
				tiles += '<div class="rc-tile">' + skeletonBlock('rc-skel--line') + skeletonBlock('rc-skel--line') + '</div>';
			}
			return (
				'<div class="rc-skel-status" role="status"><span class="rc-sr">' + esc(t('a11y.loading')) + '</span>' +
				'<div class="rc-skel-line rc-skel-line--sm"></div>' +
				'<div class="rc-skel-line rc-skel-line--xl"></div>' +
				'<div class="rc-tiles">' + tiles + '</div>' +
				'<div class="rc-panel">' +
				'<div class="rc-skel-line"></div><div class="rc-skel-line"></div><div class="rc-skel-line"></div><div class="rc-skel-line rc-skel-line--sm"></div>' +
				'</div></div>'
			);
		},
		panelSkeleton: function (rows) {
			var n = rows || 4;
			var out = '<div class="rc-skel-status" role="status"><span class="rc-sr">' + esc(t('a11y.loading')) + '</span>';
			for (var i = 0; i < n; i++) {
				out += '<div class="rc-skel-line' + (i % 3 === 0 ? ' rc-skel-line--lg' : '') + '"></div>';
			}
			return out + '</div>';
		},
		empty: function (opts) {
			opts = opts || {};
			var wrap = el('div', { className: 'rc-empty' });
			wrap.appendChild(el('span', { className: 'rc-empty__art', html: icon(opts.icon || 'cards', 30) }));
			if (opts.title) {
				wrap.appendChild(el('h2', { className: 'rc-empty__title', text: opts.title }));
			}
			if (opts.text) {
				wrap.appendChild(el('p', { className: 'rc-empty__text', text: opts.text }));
			}
			if (opts.actionLabel && opts.onAction) {
				var btn = el('button', { type: 'button', className: 'rc-btn rc-btn--primary', text: opts.actionLabel });
				btn.addEventListener('click', opts.onAction);
				wrap.appendChild(btn);
			} else if (opts.actionLabel && opts.actionHref) {
				wrap.appendChild(el('a', { className: 'rc-btn rc-btn--primary', href: opts.actionHref, text: opts.actionLabel }));
			}
			return wrap;
		},
		error: function (opts) {
			opts = opts || {};
			var wrap = el('div', { className: 'rc-empty rc-empty--error', role: 'alert' });
			wrap.appendChild(el('span', { className: 'rc-empty__art rc-empty__art--warn', html: icon('warning', 30) }));
			wrap.appendChild(el('h2', { className: 'rc-empty__title', text: opts.title || t('common.error') }));
			if (opts.text) {
				wrap.appendChild(el('p', { className: 'rc-empty__text', text: opts.text }));
			}
			if (opts.onRetry) {
				var retry = el('button', { type: 'button', className: 'rc-btn', html: icon('refresh', 18) + '<span>' + esc(t('common.retry')) + '</span>' });
				retry.addEventListener('click', opts.onRetry);
				wrap.appendChild(retry);
			}
			return wrap;
		},
		placeholder: function (opts) {
			opts = opts || {};
			var wrap = el('div', { className: 'rc-empty' });
			wrap.appendChild(el('span', { className: 'rc-empty__art', html: icon(opts.icon || 'info', 30) }));
			wrap.appendChild(el('h2', { className: 'rc-empty__title', text: opts.title || t('common.notAvailable') }));
			if (opts.text) {
				wrap.appendChild(el('p', { className: 'rc-empty__text', text: opts.text }));
			}
			return wrap;
		}
	};

	function errorFor(err) {
		if (err && err.status === 404) {
			return { notFound: true };
		}
		return { forbidden: err && err.status === 403, notFound: false };
	}

	/* ------------------------------------------------------------ formatting */

	var fmt = {
		date: function (value, style) {
			if (value === null || value === undefined || value === '') {
				return '';
			}
			var date = value instanceof Date ? value : new Date(typeof value === 'number' ? value * 1000 : value);
			if (isNaN(date.getTime())) {
				return '';
			}
			try {
				return new Intl.DateTimeFormat(RC.i18n ? RC.i18n.lang() : undefined, style || { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
			} catch (e) {
				return date.toISOString().slice(0, 10);
			}
		},
		time: function (date) {
			try {
				return new Intl.DateTimeFormat(RC.i18n ? RC.i18n.lang() : undefined, { hour: '2-digit', minute: '2-digit' }).format(date || new Date());
			} catch (e) {
				var d = date || new Date();
				return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
			}
		},
		number: function (value) {
			try {
				return new Intl.NumberFormat(RC.i18n ? RC.i18n.lang() : undefined).format(Number(value) || 0);
			} catch (e) {
				return String(value);
			}
		},
		interval: function (seconds) {
			var s = Math.max(0, Number(seconds) || 0);
			if (s < 60) {
				return t('unit.second', { n: Math.round(s) });
			}
			if (s < 3600) {
				return t('unit.min', { n: Math.max(1, Math.round(s / 60)) });
			}
			if (s < 86400) {
				return t('unit.hour', { n: Math.round(s / 3600) });
			}
			if (s < 86400 * 30) {
				return t('unit.day', { n: Math.round(s / 86400) });
			}
			if (s < 86400 * 365) {
				return t('unit.month', { n: Math.max(1, Math.round(s / (86400 * 30))) });
			}
			return t('unit.year', { n: Math.max(1, Math.round(s / (86400 * 365))) });
		}
	};

	/* ----------------------------------------------------------------- theme */

	var theme = {
		key: 'rc.theme',
		mode: function () {
			try {
				var m = window.localStorage.getItem(theme.key);
				return m === 'light' || m === 'dark' ? m : 'auto';
			} catch (e) {
				return 'auto';
			}
		},
		resolve: function (mode) {
			if (mode === 'light' || mode === 'dark') {
				return mode;
			}
			try {
				return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
			} catch (e) {
				return 'light';
			}
		},
		apply: function (mode, persist) {
			var m = mode === 'light' || mode === 'dark' ? mode : 'auto';
			var resolved = theme.resolve(m);
			var html = document.documentElement;
			html.setAttribute('data-theme', resolved);
			html.setAttribute('data-theme-mode', m);
			if (persist !== false) {
				try {
					window.localStorage.setItem(theme.key, m);
				} catch (e) {
					/* storage may be blocked */
				}
			}
			return m;
		},
		set: function (mode) {
			return theme.apply(mode, true);
		},
		init: function () {
			theme.apply(theme.mode(), false);
			try {
				var mq = window.matchMedia('(prefers-color-scheme: dark)');
				var onChange = function () {
					if (theme.mode() === 'auto') {
						theme.apply('auto', false);
					}
				};
				if (mq.addEventListener) {
					mq.addEventListener('change', onChange);
				} else if (mq.addListener) {
					mq.addListener(onChange);
				}
			} catch (e) {
				/* noop */
			}
		}
	};

	/* -------------------------------------------------------------- utilities */

	function debounce(fn, wait) {
		var timer = 0;
		function wrapped() {
			var args = arguments;
			var self = this;
			window.clearTimeout(timer);
			timer = window.setTimeout(function () {
				fn.apply(self, args);
			}, wait);
		}
		wrapped.cancel = function () {
			window.clearTimeout(timer);
		};
		wrapped.flush = function () {
			window.clearTimeout(timer);
		};
		return wrapped;
	}

	function storageGet(key, fallback) {
		try {
			var raw = window.localStorage.getItem(key);
			return raw === null ? fallback : raw;
		} catch (e) {
			return fallback;
		}
	}

	function storageSet(key, value) {
		try {
			window.localStorage.setItem(key, value);
			return true;
		} catch (e) {
			return false;
		}
	}

	function storageRemove(key) {
		try {
			window.localStorage.removeItem(key);
		} catch (e) {
			/* noop */
		}
	}

	/** Pending offline answers in the IndexedDB queue written by the service worker. */
	function queueCount() {
		return new Promise(function (resolve) {
			var idb = window.indexedDB;
			if (!idb) {
				resolve(null);
				return;
			}
			var settled = false;
			function finish(value) {
				if (settled) {
					return;
				}
				settled = true;
				resolve(value);
			}
			var req;
			try {
				req = idb.open('recall', 1);
			} catch (e) {
				finish(null);
				return;
			}
			req.onupgradeneeded = function (ev) {
				// Do not create schema here; the service worker owns it.
				try {
					ev.target.transaction.abort();
				} catch (e) {
					/* noop */
				}
				finish(null);
			};
			req.onerror = function () { finish(null); };
			req.onblocked = function () { finish(null); };
			req.onsuccess = function () {
				var db = req.result;
				var names = Array.prototype.slice.call(db.objectStoreNames || []);
				if (names.indexOf('queue') < 0) {
					db.close();
					finish(0);
					return;
				}
				try {
					var tx = db.transaction('queue', 'readonly');
					var store = tx.objectStore('queue');
					var countReq = store.count();
					countReq.onsuccess = function () { finish(Number(countReq.result) || 0); };
					countReq.onerror = function () { finish(0); };
					tx.oncomplete = function () { db.close(); };
					tx.onerror = function () { db.close(); finish(0); };
				} catch (e) {
					db.close();
					finish(0);
				}
			};
		});
	}

	function storageUsage() {
		if (!navigator.storage || typeof navigator.storage.estimate !== 'function') {
			return Promise.resolve(null);
		}
		return navigator.storage.estimate().then(function (estimate) {
			return { usage: estimate.usage || 0, quota: estimate.quota || 0 };
		}).catch(function () {
			return null;
		});
	}

	function bytes(value) {
		var n = Number(value) || 0;
		if (n < 1024) {
			return n + ' B';
		}
		if (n < 1024 * 1024) {
			return (n / 1024).toFixed(n < 10 * 1024 ? 1 : 0) + ' KB';
		}
		if (n < 1024 * 1024 * 1024) {
			return (n / (1024 * 1024)).toFixed(n < 10 * 1024 * 1024 ? 1 : 0) + ' MB';
		}
		return (n / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
	}

	RC.core = {
		version: '1.0.0'
	};
	RC.esc = esc;
	RC.md = md;
	RC.el = el;
	RC.icon = icon;
	RC.ring = ring;
	RC.animateRings = animateRings;
	RC.reducedMotion = reducedMotion;
	RC.toast = toast;
	RC.announce = announce;
	RC.modal = modal;
	RC.confirm = confirmDialog;
	RC.closeAllModals = closeAllModals;
	RC.download = download;
	RC.ui = ui;
	RC.errorFor = errorFor;
	/* Make RC.fmt callable: RC.fmt(n) → number; RC.fmt.date(...)/.time/.interval stay */
	var fmtFn = function (value) { return fmt.number(value); };
	fmtFn.date = fmt.date;
	fmtFn.time = fmt.time;
	fmtFn.number = fmt.number;
	fmtFn.interval = fmt.interval;
	RC.fmt = fmtFn;
	RC.theme = theme;
	RC.debounce = debounce;
	RC.storage = { get: storageGet, set: storageSet, remove: storageRemove };
	RC.queueCount = queueCount;
	RC.storageUsage = storageUsage;
	RC.bytes = bytes;
})();
