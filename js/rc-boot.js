/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — first script of the standalone page: runtime config from the root element
 * (no inline script, so the page runs under a strict CSP) and the small `OC` shim
 * some modules read the request token and web root from.
 */
(function () {
	'use strict';
	var root = document.getElementById('rc-root');
	if (!root) { return; }
	var d = root.dataset;
	window.RC_CONFIG = { apiBase: d.apiBase || '', requestToken: d.requestToken || '', user: d.user || '', lang: d.lang || '', home: d.home || '' };
	window.OC = window.OC || {};
	window.OC.requestToken = d.requestToken || '';
	window.OC.getRootPath = function () { return d.root || ''; };
	document.documentElement.lang = d.lang || 'de';

	function hideBoot() {
		var b = document.getElementById('recall-loading');
		if (b && b.parentNode) { b.parentNode.removeChild(b); }
	}
	window.addEventListener('load', function () { window.setTimeout(hideBoot, 350); });
	window.setTimeout(hideBoot, 4000);
})();
