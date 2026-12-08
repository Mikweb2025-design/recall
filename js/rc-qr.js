/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — offline QR code generator (no dependencies, no external services).
 * Byte mode (UTF-8), error correction M (falls back to L), versions 1–10,
 * Reed–Solomon over GF(256), eight masks with penalty scoring.
 *
 * The encoder core (GF(256) multiplication, Reed–Solomon generator/remainder, module
 * count and alignment-pattern formulas, format/version BCH codes, mask penalty scoring)
 * follows the algorithms of the "QR Code generator library" by Project Nayuki
 * (https://www.nayuki.io/page/qr-code-generator-library), re-implemented in compact ES5.
 * Because it is derived from that work, its MIT notice is reproduced here:
 *
 *   Copyright (c) Project Nayuki. (MIT License)
 *   Permission is hereby granted, free of charge, to any person obtaining a copy of
 *   this software and associated documentation files (the "Software"), to deal in
 *   the Software without restriction, including without limitation the rights to
 *   use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
 *   the Software, and to permit persons to whom the Software is furnished to do so,
 *   subject to the following conditions:
 *   - The above copyright notice and this permission notice shall be included in
 *     all copies or substantial portions of the Software.
 *   - The Software is provided "as is", without warranty of any kind, express or
 *     implied, including but not limited to the warranties of merchantability,
 *     fitness for a particular purpose and noninfringement. In no event shall the
 *     authors or copyright holders be liable for any claim, damages or other
 *     liability, whether in an action of contract, tort or otherwise, arising from,
 *     out of or in connection with the Software or the use or other dealings in the
 *     Software.
 *
 *   RC.qr.svg(text, opts)        → SVG string   (opts: size, margin, fg, bg, rounded, logo)
 *   RC.qr.mount(el, text, opts)  → puts the SVG into el
 *   RC.qr.png(text, opts)        → Promise<Blob>
 *   RC.qr.download(text, name, opts)  → saves a PNG (or SVG when name ends with .svg)
 *   RC.qr.print(text, title, opts)    → prints the code big, for the whiteboard / a sheet
 *   RC.qr.card(url, {title, subtitle, logo, actions}) → element, reusable "QR card"
 */
(function () {
	'use strict';

	var RC = (window.RC = window.RC || {});
	if (RC.qr) {
		return;
	}

	/* ------------------------------------------------------ GF(256) / RS */

	function gfMul(x, y) {
		var z = 0;
		for (var i = 7; i >= 0; i--) {
			z = (z << 1) ^ ((z >>> 7) * 0x11d);
			z ^= ((y >>> i) & 1) * x;
		}
		return z & 0xff;
	}

	function rsGenerator(degree) {
		var result = [];
		for (var i = 0; i < degree - 1; i++) { result.push(0); }
		result.push(1);
		var root = 1;
		for (var k = 0; k < degree; k++) {
			for (var j = 0; j < result.length; j++) {
				result[j] = gfMul(result[j], root);
				if (j + 1 < result.length) { result[j] ^= result[j + 1]; }
			}
			root = gfMul(root, 0x02);
		}
		return result;
	}

	function rsRemainder(data, gen) {
		var result = gen.map(function () { return 0; });
		data.forEach(function (b) {
			var factor = b ^ result.shift();
			result.push(0);
			gen.forEach(function (coef, i) { result[i] ^= gfMul(coef, factor); });
		});
		return result;
	}

	/* ------------------------------------------------------------- tables */

	// index 0 = L, 1 = M ; versions 1..10
	var ECC_PER_BLOCK = [
		[7, 10, 15, 20, 26, 18, 20, 24, 30, 18],
		[10, 16, 26, 18, 24, 16, 18, 22, 22, 26]
	];
	var NUM_BLOCKS = [
		[1, 1, 1, 1, 1, 2, 2, 2, 2, 4],
		[1, 1, 1, 2, 2, 4, 4, 4, 5, 5]
	];
	var FORMAT_BITS = [1, 0]; // L = 01, M = 00
	var MAX_VERSION = 10;

	function rawModules(ver) {
		var r = (16 * ver + 128) * ver + 64;
		if (ver >= 2) {
			var n = Math.floor(ver / 7) + 2;
			r -= (25 * n - 10) * n - 55;
			if (ver >= 7) { r -= 36; }
		}
		return r;
	}

	function dataCodewords(ver, ecc) {
		return Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ecc][ver - 1] * NUM_BLOCKS[ecc][ver - 1];
	}

	function alignPositions(ver) {
		if (ver === 1) { return []; }
		var n = Math.floor(ver / 7) + 2;
		var size = ver * 4 + 17;
		var step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
		var res = [6];
		for (var pos = size - 7; res.length < n; pos -= step) { res.splice(1, 0, pos); }
		return res;
	}

	function utf8(text) {
		var s = unescape(encodeURIComponent(String(text)));
		var out = [];
		for (var i = 0; i < s.length; i++) { out.push(s.charCodeAt(i)); }
		return out;
	}

	function bit(x, i) { return ((x >>> i) & 1) !== 0; }

	/* ------------------------------------------------------------ encoder */

	function encode(text) {
		var bytes = utf8(text);
		var ecc = 1;
		var ver = 0;
		for (ecc = 1; ecc >= 0 && !ver; ecc--) {
			for (var v = 1; v <= MAX_VERSION; v++) {
				var countBits = v <= 9 ? 8 : 16;
				var used = 4 + countBits + bytes.length * 8;
				if (bytes.length < (1 << countBits) && used <= dataCodewords(v, ecc) * 8) { ver = v; break; }
			}
		}
		ecc += 1; // loop post-decrement
		if (!ver) { throw new Error('QR: text too long (max about 270 bytes)'); }

		var bits = [];
		function put(val, len) { for (var i = len - 1; i >= 0; i--) { bits.push((val >>> i) & 1); } }
		put(4, 4);
		put(bytes.length, ver <= 9 ? 8 : 16);
		bytes.forEach(function (b) { put(b, 8); });
		var cap = dataCodewords(ver, ecc) * 8;
		put(0, Math.min(4, cap - bits.length));
		while (bits.length % 8) { bits.push(0); }
		for (var pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) { put(pad, 8); }
		var data = [];
		for (var i = 0; i < bits.length; i += 8) {
			var byte = 0;
			for (var j = 0; j < 8; j++) { byte = (byte << 1) | bits[i + j]; }
			data.push(byte);
		}

		/* blocks + Reed–Solomon + interleave */
		var nb = NUM_BLOCKS[ecc][ver - 1];
		var ebl = ECC_PER_BLOCK[ecc][ver - 1];
		var rawCw = Math.floor(rawModules(ver) / 8);
		var numShort = nb - (rawCw % nb);
		var shortLen = Math.floor(rawCw / nb);
		var blocks = [];
		var gen = rsGenerator(ebl);
		for (var b = 0, k = 0; b < nb; b++) {
			var dat = data.slice(k, k + shortLen - ebl + (b < numShort ? 0 : 1));
			k += dat.length;
			var rem = rsRemainder(dat, gen);
			if (b < numShort) { dat.push(0); }
			blocks.push(dat.concat(rem));
		}
		var all = [];
		for (var x = 0; x < blocks[0].length; x++) {
			for (var y = 0; y < blocks.length; y++) {
				if (x !== shortLen - ebl || y >= numShort) { all.push(blocks[y][x]); }
			}
		}

		return build(ver, ecc, all);
	}

	function build(ver, ecc, codewords) {
		var size = ver * 4 + 17;
		var mod = [];
		var fn = [];
		for (var r = 0; r < size; r++) {
			mod.push(new Array(size).fill(false));
			fn.push(new Array(size).fill(false));
		}
		function set(x, y, dark) { mod[y][x] = dark; fn[y][x] = true; }

		function finder(cx, cy) {
			for (var dy = -4; dy <= 4; dy++) {
				for (var dx = -4; dx <= 4; dx++) {
					var d = Math.max(Math.abs(dx), Math.abs(dy));
					var xx = cx + dx, yy = cy + dy;
					if (xx >= 0 && xx < size && yy >= 0 && yy < size) { set(xx, yy, d !== 2 && d !== 4); }
				}
			}
		}
		function drawFormat(mask) {
			var data = (FORMAT_BITS[ecc] << 3) | mask;
			var rem = data;
			for (var i = 0; i < 10; i++) { rem = (rem << 1) ^ ((rem >>> 9) * 0x537); }
			var bits = ((data << 10) | rem) ^ 0x5412;
			for (var a = 0; a <= 5; a++) { set(8, a, bit(bits, a)); }
			set(8, 7, bit(bits, 6));
			set(8, 8, bit(bits, 7));
			set(7, 8, bit(bits, 8));
			for (var b = 9; b < 15; b++) { set(14 - b, 8, bit(bits, b)); }
			for (var c = 0; c < 8; c++) { set(size - 1 - c, 8, bit(bits, c)); }
			for (var d = 8; d < 15; d++) { set(8, size - 15 + d, bit(bits, d)); }
			set(8, size - 8, true);
		}

		for (var t = 0; t < size; t++) { set(6, t, t % 2 === 0); set(t, 6, t % 2 === 0); }
		finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
		var ap = alignPositions(ver);
		ap.forEach(function (cy, i) {
			ap.forEach(function (cx, j) {
				if ((i === 0 && j === 0) || (i === 0 && j === ap.length - 1) || (i === ap.length - 1 && j === 0)) { return; }
				for (var dy = -2; dy <= 2; dy++) {
					for (var dx = -2; dx <= 2; dx++) { set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }
				}
			});
		});
		drawFormat(0);
		if (ver >= 7) {
			var rem = ver;
			for (var i = 0; i < 12; i++) { rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25); }
			var vbits = (ver << 12) | rem;
			for (var q = 0; q < 18; q++) {
				var col = bit(vbits, q);
				var a = size - 11 + (q % 3), b = Math.floor(q / 3);
				set(a, b, col); set(b, a, col);
			}
		}

		/* zig-zag data placement */
		var idx = 0;
		for (var right = size - 1; right >= 1; right -= 2) {
			if (right === 6) { right = 5; }
			for (var vert = 0; vert < size; vert++) {
				for (var j2 = 0; j2 < 2; j2++) {
					var x = right - j2;
					var up = ((right + 1) & 2) === 0;
					var y = up ? size - 1 - vert : vert;
					if (!fn[y][x] && idx < codewords.length * 8) {
						mod[y][x] = bit(codewords[idx >>> 3], 7 - (idx & 7));
						idx++;
					}
				}
			}
		}

		/* choose the mask with the lowest penalty */
		function applyMask(m) {
			for (var y = 0; y < size; y++) {
				for (var x = 0; x < size; x++) {
					var inv;
					switch (m) {
						case 0: inv = (x + y) % 2 === 0; break;
						case 1: inv = y % 2 === 0; break;
						case 2: inv = x % 3 === 0; break;
						case 3: inv = (x + y) % 3 === 0; break;
						case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
						case 5: inv = (x * y) % 2 + (x * y) % 3 === 0; break;
						case 6: inv = ((x * y) % 2 + (x * y) % 3) % 2 === 0; break;
						default: inv = ((x + y) % 2 + (x * y) % 3) % 2 === 0;
					}
					if (!fn[y][x] && inv) { mod[y][x] = !mod[y][x]; }
				}
			}
		}
		var best = 0, bestScore = Infinity;
		for (var m = 0; m < 8; m++) {
			applyMask(m);
			drawFormat(m);
			var sc = penalty(mod, size);
			if (sc < bestScore) { bestScore = sc; best = m; }
			applyMask(m);
		}
		applyMask(best);
		drawFormat(best);
		return { size: size, modules: mod, version: ver, ecc: ecc === 1 ? 'M' : 'L', mask: best, isFunction: fn };
	}

	function penalty(mod, size) {
		var score = 0, x, y, run, i;
		function line(get) {
			for (var a = 0; a < size; a++) {
				run = 1;
				for (var b = 1; b <= size; b++) {
					if (b < size && get(a, b) === get(a, b - 1)) { run++; }
					else {
						if (run >= 5) { score += 3 + (run - 5); }
						run = 1;
					}
				}
			}
		}
		line(function (a, b) { return mod[a][b]; });
		line(function (a, b) { return mod[b][a]; });
		for (y = 0; y < size - 1; y++) {
			for (x = 0; x < size - 1; x++) {
				var c = mod[y][x];
				if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) { score += 3; }
			}
		}
		var P1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
		var P2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
		function pat(get, a, b, p) {
			for (var k = 0; k < 11; k++) { if ((get(a, b + k) ? 1 : 0) !== p[k]) { return false; } }
			return true;
		}
		var gr = function (a, b) { return mod[a][b]; };
		var gc = function (a, b) { return mod[b][a]; };
		for (y = 0; y < size; y++) {
			for (x = 0; x + 11 <= size; x++) {
				if (pat(gr, y, x, P1)) { score += 40; }
				if (pat(gr, y, x, P2)) { score += 40; }
				if (pat(gc, y, x, P1)) { score += 40; }
				if (pat(gc, y, x, P2)) { score += 40; }
			}
		}
		var dark = 0;
		for (y = 0; y < size; y++) { for (x = 0; x < size; x++) { if (mod[y][x]) { dark++; } } }
		var total = size * size;
		score += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
		return score;
	}

	/* ---------------------------------------------------------------- SVG */

	function num(n) { return String(Math.round(n * 1000) / 1000); }

	function isFinderModule(x, y, size) {
		return (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
	}

	/**
	 * opts: size (px, default 256), margin (modules, default 4), fg, bg, rounded (bool),
	 * logo (true → mascot, or an SVG string), title (accessible label).
	 */
	function svg(text, opts) {
		opts = opts || {};
		var q = encode(text);
		var size = q.size;
		var margin = opts.margin === undefined ? 4 : opts.margin;
		var total = size + margin * 2;
		var px = opts.size || 256;
		var fg = opts.fg || '#0f172a';
		var bg = opts.bg === undefined ? '#ffffff' : opts.bg;
		var logo = opts.logo;
		var gap = null;
		if (logo) {
			/* clear a centred square of at most ~13% of the side (≈1.7% of the area, well inside ECC M) */
			var g = Math.max(3, Math.floor(size * 0.13));
			if (g % 2 !== size % 2) { g += 1; }
			var start = (size - g) / 2;
			gap = { a: start, b: start + g };
		}
		var out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '" width="' + px + '" height="' + px +
			'" role="img" aria-label="' + String(opts.title || 'QR code').replace(/[<>&"]/g, '') + '" shape-rendering="' + (opts.rounded ? 'geometricPrecision' : 'crispEdges') + '">';
		if (bg) { out += '<rect width="' + total + '" height="' + total + '" fill="' + bg + '"/>'; }
		var path = '', rects = '';
		for (var y = 0; y < size; y++) {
			for (var x = 0; x < size; x++) {
				if (!q.modules[y][x]) { continue; }
				if (gap && x >= gap.a && x < gap.b && y >= gap.a && y < gap.b) { continue; }
				var X = x + margin, Y = y + margin;
				if (opts.rounded && !isFinderModule(x, y, size)) {
					rects += '<rect x="' + X + '" y="' + Y + '" width="1" height="1" rx=".32"/>';
				} else {
					path += 'M' + X + ' ' + Y + 'h1v1h-1z';
				}
			}
		}
		out += '<g fill="' + fg + '">' + (path ? '<path d="' + path + '"/>' : '') + rects + '</g>';
		if (opts.rounded) {
			/* finder patterns drawn as rounded rings so the corners look soft but stay detectable */
			[[0, 0], [size - 7, 0], [0, size - 7]].forEach(function (p) {
				var X = p[0] + margin, Y = p[1] + margin;
				out += '<rect x="' + (X + 0.5) + '" y="' + (Y + 0.5) + '" width="6" height="6" rx="1.6" fill="none" stroke="' + fg + '" stroke-width="1"/>' +
					'<rect x="' + (X + 2) + '" y="' + (Y + 2) + '" width="3" height="3" rx="0.9" fill="' + fg + '"/>';
			});
		}
		if (gap) {
			var c = size / 2 + margin;
			var side = gap.b - gap.a;
			var pad = 0.35;
			out += '<rect x="' + num(c - side / 2 + pad) + '" y="' + num(c - side / 2 + pad) + '" width="' + num(side - 2 * pad) + '" height="' + num(side - 2 * pad) + '" rx="' + num(side * 0.22) + '" fill="' + (bg || '#fff') + '"/>';
			var inner = side - 2 * pad - 0.8;
			var mark = typeof logo === 'string' && logo.indexOf('<svg') === 0 ? logo : (RC.fun && RC.fun.mascot ? RC.fun.mascot('happy', 64) : '');
			if (mark) {
				mark = mark.replace(/^<svg([^>]*)>/, function (m0, attrs) {
					attrs = attrs.replace(/\s(width|height|x|y)="[^"]*"/g, '');
					return '<svg' + attrs + ' x="' + num(c - inner / 2) + '" y="' + num(c - inner / 2) + '" width="' + num(inner) + '" height="' + num(inner) + '">';
				});
				out += mark;
			}
		}
		return out + '</svg>';
	}

	function matrix(text) {
		var q = encode(text);
		return { size: q.size, version: q.version, ecc: q.ecc, mask: q.mask, modules: q.modules };
	}

	/* ------------------------------------------------------ UI utilities */

	var TT = {
		'title': ['QR code', 'QR-Code', 'Codice QR'],
		'scan': ['Scan with your phone camera', 'Mit der Handykamera scannen', 'Inquadra con la fotocamera'],
		'png': ['Download PNG', 'PNG herunterladen', 'Scarica PNG'],
		'print': ['Print', 'Drucken', 'Stampa'],
		'fail': ['Could not create the QR code', 'QR-Code konnte nicht erstellt werden', 'Impossibile creare il codice QR'],
		'saved': ['Saved', 'Gespeichert', 'Salvato']
	};
	function qt(key) {
		var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'en';
		var row = TT[key];
		return row ? row[l === 'de' ? 1 : l === 'it' ? 2 : 0] : key;
	}
	function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

	function mount(el, text, opts) {
		if (!el) { return null; }
		try { el.innerHTML = svg(text, opts); } catch (e) { el.textContent = qt('fail'); }
		return el;
	}

	function png(text, opts) {
		opts = Object.assign({}, opts || {});
		var px = opts.size || 1024;
		opts.size = px;
		var markup = svg(text, opts);
		return new Promise(function (resolve, reject) {
			var img = new Image();
			img.onload = function () {
				var cv = document.createElement('canvas');
				cv.width = px; cv.height = px;
				var g = cv.getContext('2d');
				g.fillStyle = opts.bg || '#ffffff';
				g.fillRect(0, 0, px, px);
				g.drawImage(img, 0, 0, px, px);
				cv.toBlob(function (b) { b ? resolve(b) : reject(new Error('toBlob')); }, 'image/png');
			};
			img.onerror = function () { reject(new Error('image')); };
			img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
		});
	}

	function saveBlob(blob, filename) {
		var a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = filename;
		document.body.appendChild(a);
		a.click();
		window.setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) { a.parentNode.removeChild(a); } }, 1000);
	}

	function download(text, filename, opts) {
		filename = filename || 'recall-qr.png';
		if (/\.svg$/i.test(filename)) {
			saveBlob(new Blob([svg(text, opts)], { type: 'image/svg+xml' }), filename);
			return Promise.resolve();
		}
		return png(text, opts).then(function (blob) { saveBlob(blob, filename); if (RC.toast) { RC.toast(qt('saved'), 'success'); } })
			.catch(function () { if (RC.toast) { RC.toast(qt('fail'), 'error'); } });
	}

	/** Prints the code large (whiteboard / handout): a print-only layer, hidden on screen. */
	function print(text, title, opts) {
		var layer = document.createElement('div');
		layer.className = 'rc-qrprint';
		var big = Object.assign({ size: 720, logo: false }, opts || {});
		layer.innerHTML = '<div class="rc-qrprint__sheet"><h1>' + esc(title || 'Recall') + '</h1>' + svg(text, big) +
			'<p class="rc-qrprint__scan">' + esc(qt('scan')) + '</p><p class="rc-qrprint__url">' + esc(text) + '</p></div>';
		document.body.appendChild(layer);
		document.body.classList.add('rc-printing-qr');
		var done = function () {
			document.body.classList.remove('rc-printing-qr');
			if (layer.parentNode) { layer.parentNode.removeChild(layer); }
			window.removeEventListener('afterprint', done);
		};
		window.addEventListener('afterprint', done);
		window.setTimeout(function () { try { window.print(); } catch (e) { done(); } }, 60);
	}

	/**
	 * Reusable card: framed QR, title, subtitle and (optionally) PNG / print buttons.
	 * opts: title, subtitle, logo (default true), rounded (default true), actions (default true), size, filename.
	 */
	function card(url, opts) {
		opts = opts || {};
		var el = document.createElement('div');
		el.className = 'rc-qrcard';
		var code = Object.assign({ size: opts.size || 240, logo: opts.logo !== false, rounded: opts.rounded !== false, fg: opts.fg || '#0b3b45', margin: 2 }, {});
		var markup;
		try { markup = svg(url, code); } catch (e) { markup = '<p class="rc-muted">' + esc(qt('fail')) + '</p>'; }
		el.innerHTML = '<div class="rc-qrcard__frame"><div class="rc-qrcard__code">' + markup + '</div></div>' +
			(opts.title ? '<h3 class="rc-qrcard__title">' + esc(opts.title) + '</h3>' : '') +
			'<p class="rc-qrcard__sub">' + esc(opts.subtitle || qt('scan')) + '</p>' +
			(opts.actions === false ? '' : '<div class="rc-qrcard__btns"><button type="button" class="rc-btn" data-qr="png">⬇️ ' + esc(qt('png')) + '</button>' +
				'<button type="button" class="rc-btn" data-qr="print">🖨️ ' + esc(qt('print')) + '</button></div>');
		var b1 = el.querySelector('[data-qr="png"]');
		var b2 = el.querySelector('[data-qr="print"]');
		var file = opts.filename || ('recall-qr' + (opts.title ? '-' + String(opts.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : '') + '.png');
		if (b1) { b1.addEventListener('click', function () { download(url, file, { size: 1024, logo: code.logo, rounded: code.rounded, fg: code.fg, margin: 4 }); }); }
		if (b2) { b2.addEventListener('click', function () { print(url, opts.title || 'Recall', { rounded: code.rounded, fg: '#000000' }); }); }
		return el;
	}

	RC.qr = { svg: svg, matrix: matrix, mount: mount, png: png, download: download, print: print, card: card };
})();
