/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — Memory Garden, the drawing half: how a card's FSRS state becomes a plant.
 * No network and no page elements in here: numbers in, canvas strokes out.
 *
 *   stability       -> growth stage (seed, sprout, flower, bush, tree) and size inside the stage
 *   retrievability  -> freshness: upright and vivid down to drooping, pale and losing leaves
 *   lapses          -> a wooden stake with one tie per lapse (three at most)
 *   card id         -> species, colour, lean and leaf positions, the same on every visit
 *
 * Three levels of detail keep a garden of thousands smooth.
 */
(function () {
	'use strict';

	var RC = window.RC = window.RC || {};
	if (RC.gardenArt) { return; }

	var TAU = Math.PI * 2;
	/** Stability in days from which a plant is a flower, a bush, a tree. Everything reviewed is at least a sprout. */
	var STAGES = ['seed', 'sprout', 'flower', 'bush', 'tree'];
	var FLOWER_FROM = 4;
	var BUSH_FROM = 21;
	var TREE_FROM = 90;

	function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

	/* ---------------------------------------------------------------- model */

	/** Same formula as lib/Domain/Fsrs.php; the constants come from the server with every garden. */
	function retrievability(days, stability, curve) {
		if (!(stability > 0)) { return 0; }
		return Math.pow(1 + curve.factor * Math.max(0, days) / stability, curve.decay);
	}

	/**
	 * State of a plant on a given day. mode 'stop': nothing is reviewed any more;
	 * mode 'tend': the reviews of plant.plan happen. `day` may be a fraction while time runs.
	 */
	function stateAt(plant, day, mode, curve) {
		var stability = plant.seed ? 0 : plant.stability;
		var last = plant.seed ? null : -plant.age;
		if (mode === 'tend' && day > 0) {
			var plan = plant.plan || [];
			for (var i = 0; i < plan.length; i++) {
				if (plan[i][0] > day && plan[i][1] >= day) { break; }
				last = plan[i][1];
				stability = plan[i][2];
			}
		}
		if (last === null) { return { seed: true, stability: 0, r: 0, stage: 0 }; }
		return { seed: false, stability: stability, r: retrievability(day - last, stability, curve), stage: stageOf(stability) };
	}
	function stageOf(stability) {
		return !(stability > 0) ? 0 : stability < FLOWER_FROM ? 1 : stability < BUSH_FROM ? 2 : stability < TREE_FROM ? 3 : 4;
	}
	/** Position inside the stage, 0..1, on a logarithmic scale because stability grows in factors. */
	function growth(stability) {
		var s = stageOf(stability);
		var from = [0, 0.3, FLOWER_FROM, BUSH_FROM, TREE_FROM][s];
		var to = [1, FLOWER_FROM, BUSH_FROM, TREE_FROM, 720][s];
		return s === 0 ? 0 : clamp(Math.log(stability / from) / Math.log(to / from), 0, 1);
	}
	/** 0 = fresh, 1 = withered. A card at its due date (90 %) only just starts to droop. */
	function wilt(r) { return clamp((0.93 - r) / 0.53, 0, 1); }
	function mood(r) { return r >= 0.9 ? 'fresh' : r >= 0.75 ? 'thirsty' : r >= 0.55 ? 'droopy' : 'withered'; }

	/* --------------------------------------------------------------- traits */

	function rng(seed) {
		var a = (Math.imul(seed | 0, 2654435761) ^ 0x9e3779b9) >>> 0;
		return function () {
			a = (a + 0x6d2b79f5) | 0;
			var t = Math.imul(a ^ (a >>> 15), 1 | a);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}
	var BLOOMS = [
		{ kind: 'daisy', petal: [255, 250, 240], heart: [246, 190, 52] },
		{ kind: 'daisy', petal: [246, 141, 178], heart: [250, 204, 80] },
		{ kind: 'tulip', petal: [236, 84, 92], heart: [190, 44, 66] },
		{ kind: 'tulip', petal: [250, 176, 64], heart: [226, 124, 34] },
		{ kind: 'bell', petal: [128, 118, 236], heart: [92, 80, 200] },
		{ kind: 'spike', petal: [166, 122, 232], heart: [122, 84, 196] },
		{ kind: 'sun', petal: [250, 190, 40], heart: [112, 68, 38] },
		{ kind: 'poppy', petal: [240, 92, 66], heart: [58, 38, 52] },
		{ kind: 'poppy', petal: [232, 104, 160], heart: [96, 40, 84] }
	];
	/** Everything that makes a plant recognisable, derived from the card id alone. */
	function traits(id) {
		var r = rng(id);
		var rnd = [];
		var bloom = Math.floor(r() * BLOOMS.length);
		var out = {
			bloom: bloom,
			dir: r() < 0.5 ? -1 : 1,
			lean: (r() - 0.5) * 0.12,
			size: 0.9 + r() * 0.2,
			green: Math.floor(r() * 3),
			petals: 9 + Math.floor(r() * 4),
			crown: Math.floor(r() * 3),
			dx: r() - 0.5,
			dy: r() - 0.5,
			rnd: rnd
		};
		for (var i = 0; i < 24; i++) { rnd.push(r()); }
		return out;
	}

	/* -------------------------------------------------------------- colours */

	var GREENS = [[70, 160, 88], [52, 146, 96], [98, 168, 74]];
	var DRY_LEAF = [186, 164, 112];
	var DRY_PETAL = [206, 190, 166];
	var BARK = [128, 88, 60];
	var DRY_BARK = [146, 124, 104];
	var STEPS = 24;
	var memo = {};
	function css(c, light, night) {
		var k = light < 0 ? 1 + light : 1;
		var add = light > 0 ? light : 0;
		var out = [0, 1, 2].map(function (i) {
			var v = c[i] * k;
			v += (255 - v) * add;
			if (night) { v = v * [0.78, 0.84, 0.92][i] + [6, 8, 18][i]; }
			return Math.round(clamp(v, 0, 255));
		});
		return 'rgb(' + out.join(',') + ')';
	}
	/** Colour between fresh and dry; cached, because thousands of plants share a few hundred tones. */
	function tone(name, fresh, dry, w, light, night) {
		var step = Math.round(w * STEPS);
		var key = name + '|' + step + '|' + light + (night ? 'n' : 'd');
		if (memo[key]) { return memo[key]; }
		var f = step / STEPS;
		memo[key] = css([0, 1, 2].map(function (i) { return fresh[i] + (dry[i] - fresh[i]) * f; }), light, night);
		return memo[key];
	}

	/* -------------------------------------------------------- small strokes */

	function blob(ctx, x, y, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
	function oval(ctx, x, y, rx, ry, rot, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill(); }
	function leaf(ctx, x, y, len, angle, fill, vein) {
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(angle);
		ctx.fillStyle = fill;
		ctx.beginPath();
		ctx.moveTo(0, 0);
		ctx.bezierCurveTo(len * 0.25, -len * 0.34, len * 0.75, -len * 0.26, len, 0);
		ctx.bezierCurveTo(len * 0.7, len * 0.2, len * 0.25, len * 0.2, 0, 0);
		ctx.fill();
		if (vein) {
			ctx.strokeStyle = vein;
			ctx.lineWidth = Math.max(0.6, len * 0.035);
			ctx.beginPath();
			ctx.moveTo(len * 0.08, 0);
			ctx.quadraticCurveTo(len * 0.5, -len * 0.06, len * 0.86, 0);
			ctx.stroke();
		}
		ctx.restore();
	}
	function quad(a, b, c, t) { var m = 1 - t; return m * m * a + 2 * m * t * b + t * t * c; }

	/* --------------------------------------------------------------- blooms */

	function bloomHead(ctx, tr, r, w, night) {
		var b = BLOOMS[tr.bloom];
		var name = 'p' + tr.bloom;
		var main = tone(name, b.petal, DRY_PETAL, w * 0.92, 0, night);
		var dark = tone(name, b.petal, DRY_PETAL, w * 0.92, -0.14, night);
		var lite = tone(name, b.petal, DRY_PETAL, w * 0.92, 0.28, night);
		var heart = tone('h' + tr.bloom, b.heart, [150, 128, 104], w * 0.8, 0, night);
		var i, a, n;
		/* an old bloom closes a little and loses petals */
		var close = 1 - w * 0.28;
		if (b.kind === 'daisy' || b.kind === 'sun') {
			n = b.kind === 'sun' ? tr.petals + 5 : tr.petals;
			var lost = Math.floor(Math.max(0, w - 0.45) * n);
			for (var ring = 0; ring < 2; ring++) {
				for (i = ring; i < n; i += 2) {
					if (((i * 7 + tr.bloom) % n) < lost) { continue; }
					a = i / n * TAU + tr.rnd[0];
					ctx.save();
					ctx.rotate(a);
					oval(ctx, r * 0.62 * close, 0, r * 0.46 * close, r * (b.kind === 'sun' ? 0.17 : 0.2), 0, ring ? main : dark);
					ctx.restore();
				}
			}
			var hr = r * (b.kind === 'sun' ? 0.44 : 0.3);
			blob(ctx, 0, 0, hr, heart);
			oval(ctx, -hr * 0.25, -hr * 0.3, hr * 0.5, hr * 0.38, 0, tone('h' + tr.bloom, b.heart, [150, 128, 104], w * 0.8, 0.22, night));
			return;
		}
		if (b.kind === 'poppy') {
			for (i = 0; i < 4; i++) {
				if (w > 0.8 && i === 1) { continue; }
				a = i * TAU / 4 + tr.rnd[0];
				oval(ctx, Math.cos(a) * r * 0.42 * close, Math.sin(a) * r * 0.4 * close, r * 0.56 * close, r * 0.48 * close, a, i % 2 ? main : dark);
			}
			oval(ctx, -r * 0.3, -r * 0.34, r * 0.24, r * 0.14, -0.6, lite);
			blob(ctx, 0, 0, r * 0.23, heart);
			for (i = 0; i < 7; i++) { a = i / 7 * TAU; blob(ctx, Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32, r * 0.045, heart); }
			return;
		}
		/* tulip: a cup of three petals */
		ctx.scale(close, 1);
		ctx.fillStyle = dark;
		ctx.beginPath();
		ctx.moveTo(-r * 0.5, r * 0.3);
		ctx.bezierCurveTo(-r * 0.85, -r * 0.3, -r * 0.6, -r * 0.8, -r * 0.5, -r * 1.02);
		ctx.quadraticCurveTo(-r * 0.2, -r * 0.8, 0, -r * 0.5);
		ctx.quadraticCurveTo(r * 0.2, -r * 0.8, r * 0.5, -r * 1.02);
		ctx.bezierCurveTo(r * 0.6, -r * 0.8, r * 0.85, -r * 0.3, r * 0.5, r * 0.3);
		ctx.quadraticCurveTo(0, r * 0.78, -r * 0.5, r * 0.3);
		ctx.fill();
		ctx.fillStyle = main;
		ctx.beginPath();
		ctx.moveTo(0, r * 0.55);
		ctx.bezierCurveTo(-r * 0.62, r * 0.3, -r * 0.42, -r * 0.6, 0, -r * 1.08);
		ctx.bezierCurveTo(r * 0.42, -r * 0.6, r * 0.62, r * 0.3, 0, r * 0.55);
		ctx.fill();
		oval(ctx, -r * 0.13, -r * 0.3, r * 0.09, r * 0.38, 0.1, lite);
	}
	/** Tiny five-petal blossom for bushes and trees. */
	function blossom(ctx, x, y, r, tr, w, night, lod) {
		var b = BLOOMS[tr.bloom];
		var fill = tone('p' + tr.bloom, b.petal, DRY_PETAL, w, 0.06, night);
		if (lod < 2) { blob(ctx, x, y, r, fill); return; }
		for (var i = 0; i < 5; i++) {
			var a = i / 5 * TAU + x;
			blob(ctx, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.52, fill);
		}
		blob(ctx, x, y, r * 0.34, tone('bh', [250, 204, 80], [170, 146, 110], w, 0, night));
	}

	/* --------------------------------------------------------------- stages */

	function drawSeed(ctx, u, tr, night, lod) {
		oval(ctx, 0, 0, u * 0.2, u * 0.075, 0, css([122, 86, 60], 0, night));
		if (lod === 0) { return; }
		oval(ctx, 0, -u * 0.025, u * 0.15, u * 0.05, 0, css([146, 106, 74], 0, night));
		oval(ctx, tr.dir * u * 0.02, -u * 0.075, u * 0.052, u * 0.036, tr.dir * 0.5, css([226, 190, 134], 0, night));
		if (lod > 1) { oval(ctx, tr.dir * u * 0.02 - u * 0.012, -u * 0.086, u * 0.02, u * 0.011, tr.dir * 0.5, css([250, 232, 198], 0, night)); }
	}

	function drawStake(ctx, h, u, tr, lapses, night, lod) {
		var x = -tr.dir * u * 0.1;
		ctx.strokeStyle = css([176, 132, 88], 0, night);
		ctx.lineCap = 'round';
		ctx.lineWidth = Math.max(1, u * 0.026);
		ctx.beginPath();
		ctx.moveTo(x, u * 0.02);
		ctx.lineTo(x * 0.8, -h);
		ctx.stroke();
		if (lod < 2) { return; }
		ctx.strokeStyle = css([214, 92, 84], 0, night);
		ctx.lineWidth = Math.max(0.8, u * 0.024);
		for (var i = 0; i < Math.min(3, lapses); i++) {
			var y = -h * (0.86 - i * 0.2);
			ctx.beginPath();
			ctx.ellipse(x * 0.42, y, Math.abs(x) * 0.62, u * 0.018, tr.dir * 0.14, 0, TAU);
			ctx.stroke();
		}
	}

	/** Leaves or petals that already fell, always at the same spots. */
	function litter(ctx, u, tr, w, name, fresh, dry, night) {
		var n = Math.round(Math.max(0, w - 0.4) * 9);
		for (var i = 0; i < n; i++) {
			var side = i % 2 ? 1 : -1;
			leaf(ctx, side * u * (0.1 + tr.rnd[i] * 0.26), u * (0.01 + tr.rnd[i + 6] * 0.05), u * 0.075, tr.rnd[i + 12] * TAU, tone(name, fresh, dry, w, -0.05, night));
		}
	}

	function drawStemmed(ctx, u, tr, st, w, night, lod) {
		var g = growth(st.stability);
		var green = GREENS[tr.green];
		var stem = tone('g' + tr.green, green, DRY_LEAF, w, -0.16, night);
		var leafA = tone('g' + tr.green, green, DRY_LEAF, w, 0.04, night);
		var leafB = tone('g' + tr.green, green, DRY_LEAF, w, 0.16, night);
		var sprout = st.stage === 1;
		var h = u * tr.size * (sprout ? 0.2 + 0.16 * g : 0.56 + 0.26 * g);
		/* the stem rises, then arcs over: the thirstier, the lower the head hangs */
		var tipX = u * tr.lean + tr.dir * h * 0.46 * w;
		var tipY = -h * (1 - 0.5 * w * w - 0.08 * w);
		var midX = u * tr.lean * 0.4 + tr.dir * h * 0.02;
		var midY = -h * (0.62 + 0.42 * w);
		ctx.strokeStyle = stem;
		ctx.lineCap = 'round';
		ctx.lineWidth = Math.max(lod === 0 ? 0.8 : 1.1, u * (sprout ? 0.03 : 0.034));
		ctx.beginPath();
		ctx.moveTo(0, 0);
		ctx.quadraticCurveTo(midX, midY, tipX, tipY);
		ctx.stroke();
		var hang = tr.dir * w * 1.9;

		if (sprout) {
			if (lod === 0) { blob(ctx, tipX, tipY, u * 0.09, leafA); return h; }
			var open = 0.55 + w * 1.25;
			var len = u * (0.15 + 0.07 * g);
			leaf(ctx, tipX, tipY, len, -Math.PI / 2 + open + hang * 0.3, leafA, lod > 1 ? stem : null);
			leaf(ctx, tipX, tipY, len * 0.92, -Math.PI / 2 - open + hang * 0.3, leafB, lod > 1 ? stem : null);
			return h;
		}

		if (lod > 0) {
			var pairs = lod > 1 ? 3 : 2;
			for (var i = 0; i < pairs; i++) {
				var t = 0.2 + i * 0.19;
				var side = (i % 2 ? 1 : -1) * tr.dir;
				var base = side > 0 ? -0.55 : Math.PI + 0.55;
				leaf(ctx, quad(0, midX, tipX, t), quad(0, midY, tipY, t), u * (0.24 - i * 0.03), base + side * (w * 1.15 + (tr.rnd[i] - 0.5) * 0.3), i % 2 ? leafB : leafA, lod > 1 ? stem : null);
			}
		}
		var b = BLOOMS[tr.bloom];
		var r = u * (0.15 + 0.045 * g);
		var petal = tone('p' + tr.bloom, b.petal, DRY_PETAL, w * 0.92, 0, night);
		if (lod === 0) { blob(ctx, tipX, tipY, r * 1.05, petal); return h; }
		if (b.kind === 'spike' || b.kind === 'bell') {
			var n = b.kind === 'spike' ? 9 : 5;
			var keep = Math.ceil(n * (1 - Math.max(0, w - 0.5) * 0.9));
			var shade = tone('p' + tr.bloom, b.petal, DRY_PETAL, w * 0.92, -0.16, night);
			var lite = tone('p' + tr.bloom, b.petal, DRY_PETAL, w * 0.92, 0.22, night);
			for (i = 0; i < keep; i++) {
				var tt = 1 - i / n * 0.52;
				var px = quad(0, midX, tipX, tt);
				var py = quad(0, midY, tipY, tt);
				var s = i % 2 ? 1 : -1;
				if (b.kind === 'spike') {
					oval(ctx, px + s * u * 0.03, py, u * (0.03 + i * 0.0035), u * 0.046, s * 0.5, i % 3 ? petal : (i % 2 ? shade : lite));
				} else {
					var bx = px + s * u * 0.085;
					var by = py + u * 0.03;
					var br = u * (0.05 + i * 0.006);
					ctx.fillStyle = i % 2 ? petal : shade;
					ctx.beginPath();
					ctx.moveTo(bx - br * 0.45, by - br);
					ctx.quadraticCurveTo(bx, by - br * 1.7, bx + br * 0.45, by - br);
					ctx.quadraticCurveTo(bx + br * 0.7, by + br * 0.4, bx + br * 1.15, by + br * 0.95);
					ctx.quadraticCurveTo(bx, by + br * 0.55, bx - br * 1.15, by + br * 0.95);
					ctx.quadraticCurveTo(bx - br * 0.7, by + br * 0.4, bx - br * 0.45, by - br);
					ctx.fill();
					if (lod > 1) { oval(ctx, bx - br * 0.2, by - br * 0.3, br * 0.14, br * 0.5, 0.1, lite); }
				}
			}
		} else {
			ctx.save();
			ctx.translate(tipX, tipY);
			ctx.rotate(hang + tr.lean);
			if (lod === 1) {
				blob(ctx, 0, 0, r, petal);
				blob(ctx, 0, 0, r * 0.4, tone('h' + tr.bloom, b.heart, [150, 128, 104], w * 0.8, 0, night));
			} else {
				bloomHead(ctx, tr, b.kind === 'sun' ? r * 1.18 : r, w, night);
			}
			ctx.restore();
		}
		if (lod > 1) { litter(ctx, u, tr, w, 'p' + tr.bloom, b.petal, DRY_PETAL, night); }
		return h + r;
	}

	/** Crown of a bush or tree: clusters from dark (back) to light (front, top left). */
	function crown(ctx, pts, scale, tr, w, night, lod) {
		var green = GREENS[tr.green];
		var name = 'g' + tr.green;
		var passes = lod > 1 ? 3 : lod === 1 ? 2 : 1;
		for (var pass = 0; pass < passes; pass++) {
			ctx.fillStyle = tone(name, green, DRY_LEAF, w, [-0.2, 0, 0.15][pass], night);
			ctx.beginPath();
			for (var i = 0; i < pts.length; i++) {
				if (w > 0.35 && (i * 5 + tr.crown) % pts.length < (w - 0.35) * pts.length * 0.62) { continue; }
				var p = pts[i];
				var r = p[2] * scale * (1 - w * 0.2) * [1, 0.84, 0.5][pass];
				var x = p[0] * scale - (pass * 0.045 * scale);
				var y = p[1] * scale + w * scale * 0.08 * Math.abs(p[0]) * 3 - (pass * 0.055 * scale);
				ctx.moveTo(x + r, y);
				ctx.arc(x, y, r, 0, TAU);
			}
			ctx.fill();
		}
	}
	var DOME = [[-0.27, -0.13, 0.16], [0.27, -0.14, 0.16], [0, -0.16, 0.2], [-0.17, -0.3, 0.16], [0.17, -0.31, 0.16], [0, -0.4, 0.15], [-0.34, -0.09, 0.1], [0.35, -0.09, 0.1]];
	var CROWNS = [
		/* round */ [[-0.24, -0.5, 0.17], [0.24, -0.5, 0.17], [0, -0.52, 0.2], [-0.2, -0.7, 0.17], [0.2, -0.7, 0.17], [0, -0.84, 0.17], [0, -0.66, 0.2]],
		/* tall */ [[-0.15, -0.44, 0.15], [0.15, -0.44, 0.15], [0, -0.56, 0.18], [-0.11, -0.68, 0.14], [0.11, -0.7, 0.14], [0, -0.84, 0.13], [0, -0.96, 0.08]],
		/* wide */ [[-0.32, -0.56, 0.15], [0.32, -0.56, 0.15], [-0.12, -0.6, 0.18], [0.13, -0.6, 0.18], [-0.2, -0.73, 0.15], [0.2, -0.73, 0.15], [0, -0.78, 0.16]]
	];

	function drawBush(ctx, u, tr, st, w, night, lod) {
		var scale = u * tr.size * (0.8 + 0.24 * growth(st.stability));
		var i;
		if (lod > 0) {
			ctx.strokeStyle = tone('bark', BARK, DRY_BARK, w, 0, night);
			ctx.lineCap = 'round';
			ctx.lineWidth = Math.max(1, u * 0.024);
			ctx.beginPath();
			for (i = -2; i <= 2; i++) {
				ctx.moveTo(i * scale * 0.02, 0);
				ctx.quadraticCurveTo(i * scale * 0.05, -scale * 0.2, i * scale * 0.13, -scale * (0.4 - Math.abs(i) * 0.06));
			}
			ctx.stroke();
		}
		crown(ctx, DOME, scale, tr, w, night, lod);
		if (lod > 0) {
			var n = Math.round((lod > 1 ? 9 : 5) * (1 - w * 0.85));
			for (i = 0; i < n; i++) {
				var p = DOME[(i * 5 + tr.crown) % 6];
				blossom(ctx, (p[0] + (tr.rnd[i] - 0.5) * 0.17) * scale, (p[1] + (tr.rnd[i + 9] - 0.5) * 0.15) * scale + w * scale * 0.05, scale * 0.045, tr, w, night, lod);
			}
			if (lod > 1) { litter(ctx, u, tr, w, 'g' + tr.green, GREENS[tr.green], DRY_LEAF, night); }
		}
		return scale * 0.56;
	}

	function drawTree(ctx, u, tr, st, w, night, lod) {
		var scale = u * tr.size * (0.98 + 0.24 * growth(st.stability));
		var pts = CROWNS[tr.crown];
		var bark = tone('bark', BARK, DRY_BARK, w, 0, night);
		var tw = scale * 0.05;
		ctx.fillStyle = bark;
		ctx.beginPath();
		ctx.moveTo(-tw * 1.5, 0);
		ctx.quadraticCurveTo(-tw * 0.7, -scale * 0.12, -tw * 0.62, -scale * 0.5);
		ctx.lineTo(tw * 0.62, -scale * 0.5);
		ctx.quadraticCurveTo(tw * 0.7, -scale * 0.12, tw * 1.5, 0);
		ctx.fill();
		var i;
		if (lod > 0) {
			ctx.strokeStyle = bark;
			ctx.lineCap = 'round';
			ctx.lineWidth = Math.max(1, scale * 0.03);
			ctx.beginPath();
			for (i = 0; i < 5; i++) {
				ctx.moveTo(0, -scale * (0.3 + i * 0.04));
				ctx.quadraticCurveTo(pts[i][0] * scale * 0.4, pts[i][1] * scale * 0.86, pts[i][0] * scale, pts[i][1] * scale);
			}
			ctx.stroke();
		}
		crown(ctx, pts, scale, tr, w, night, lod);
		if (lod > 0) {
			var n = Math.round((lod > 1 ? 12 : 6) * (1 - w * 0.9));
			for (i = 0; i < n; i++) {
				var p = pts[(i * 2 + tr.bloom) % pts.length];
				blossom(ctx, (p[0] + (tr.rnd[i] - 0.5) * 0.2) * scale, (p[1] + (tr.rnd[i + 11] - 0.5) * 0.18) * scale + w * scale * 0.05, scale * 0.032, tr, w, night, lod);
			}
			if (lod > 1) { litter(ctx, u, tr, w, 'g' + tr.green, GREENS[tr.green], DRY_LEAF, night); }
		}
		return scale * (tr.crown === 1 ? 1.04 : 1);
	}

	/**
	 * Draws one plant with its foot at (x, y). u = size unit in canvas units, lod 0..2.
	 * Returns the height, for hit tests and markers.
	 */
	function drawPlant(ctx, x, y, u, tr, st, lapses, opt) {
		var lod = opt.lod;
		var w = st.seed ? 0 : wilt(st.r);
		var night = !!opt.night;
		ctx.save();
		ctx.translate(x, y);
		if (lod > 0 && !st.seed) {
			oval(ctx, u * 0.05, u * 0.015, u * (st.stage === 4 ? 0.34 : st.stage === 3 ? 0.36 : 0.17), u * 0.055, 0, night ? 'rgba(0,0,0,.26)' : 'rgba(40,30,20,.17)');
			if (st.stage < 3) { oval(ctx, 0, u * 0.01, u * 0.13, u * 0.045, 0, css([112, 78, 56], 0, night)); }
		}
		if (opt.grow !== undefined && opt.grow < 1) { ctx.scale(opt.grow, opt.grow); }
		var h;
		if (st.seed) {
			drawSeed(ctx, u, tr, night, lod);
			h = u * 0.14;
		} else {
			if (lapses > 0 && lod > 0) {
				drawStake(ctx, u * tr.size * [0, 0.34, 0.5, 0.62, 0.56][st.stage], u, tr, lapses, night, lod);
			}
			h = (st.stage < 3 ? drawStemmed : st.stage === 3 ? drawBush : drawTree)(ctx, u, tr, st, w, night, lod);
		}
		ctx.restore();
		return h;
	}

	/** Water drop above a plant whose card is due now. */
	function drawDrop(ctx, x, y, s, night) {
		ctx.save();
		ctx.translate(x, y);
		ctx.beginPath();
		ctx.moveTo(0, -s);
		ctx.bezierCurveTo(s * 0.25, -s * 0.45, s * 0.62, -s * 0.12, s * 0.62, s * 0.24);
		ctx.arc(0, s * 0.24, s * 0.62, 0, Math.PI);
		ctx.bezierCurveTo(-s * 0.62, -s * 0.12, -s * 0.25, -s * 0.45, 0, -s);
		ctx.fillStyle = night ? '#60b8f5' : '#2e90e0';
		ctx.strokeStyle = night ? 'rgba(10,18,34,.75)' : 'rgba(255,255,255,.95)';
		ctx.lineWidth = s * 0.28;
		ctx.lineJoin = 'round';
		ctx.stroke();
		ctx.fill();
		oval(ctx, -s * 0.22, s * 0.22, s * 0.12, s * 0.22, 0.3, 'rgba(255,255,255,.75)');
		ctx.restore();
	}

	/* --------------------------------------------------------------- layout */

	/**
	 * Places n plants in staggered rows between horizon and foreground, in card order from the
	 * back left to the front right, as large as they fit.
	 * @return {{u:number, rows:Array<{y:number,scale:number}>, spots:Array<{x:number,y:number,u:number}>}}
	 */
	function layout(list, W, H) {
		var n = list.length;
		var out = { u: 0, rows: [], spots: [] };
		if (!n) { return out; }
		var padX = Math.max(10, W * 0.025);
		var top = H * 0.4;
		var bottom = H * 0.93;
		var usable = W - padX * 2;
		var gap = 0.5;
		function unit(c) {
			var r = Math.ceil(n / c);
			return Math.min(usable / (c + (r > 1 ? 0.5 : 0)), r > 1 ? (bottom - top) / ((r - 1) * gap) : Infinity, H * 0.44);
		}
		var best = 0;
		var cols = 1;
		var c;
		for (c = 1; c <= n && usable / c >= best; c++) { best = Math.max(best, unit(c)); }
		/* slightly smaller plants are worth it when they stand in fewer rows and hide each other less */
		for (c = 1; c <= n && usable / c >= best * 0.88; c++) { if (unit(c) >= best * 0.88) { cols = c; } }
		best = unit(cols);
		var rows = Math.ceil(n / cols);
		var dy = rows > 1 ? Math.min((bottom - top) / (rows - 1), best * 0.72) : 0;
		var y0 = rows > 1 ? bottom - (bottom - top - dy * (rows - 1)) * 0.4 - dy * (rows - 1) : H * 0.84;
		var cw = usable / (cols + (rows > 1 ? 0.5 : 0));
		var k = 0;
		out.u = best;
		for (var row = 0; row < rows; row++) {
			var z = rows > 1 ? row / (rows - 1) : 1;
			var scale = 0.8 + 0.2 * z;
			var y = y0 + dy * row;
			var inRow = row === 0 ? n - cols * (rows - 1) : cols; /* the short row stands at the back */
			var x0 = padX + (rows > 1 ? (row % 2 ? 0.5 : 0) * cw : 0) + (cols - inRow) * cw / 2;
			out.rows.push({ y: y, scale: scale, count: inRow });
			for (var i = 0; i < inRow; i++, k++) {
				var tr = list[k].traits;
				var x = x0 + (i + 0.5 + tr.dx * 0.22) * cw;
				x = W / 2 + (x - W / 2) * (0.94 + 0.06 * z);
				out.spots.push({ x: x, y: y + tr.dy * dy * 0.2, u: best * scale });
			}
		}
		return out;
	}

	/* ---------------------------------------------------------------- scene */

	function skyOf(hour, night) {
		if (night) { return { sky: ['#131a33', '#24305a', '#3d4a78'], hills: ['#27345c', '#20304e'], grass: ['#274a42', '#17302e'], bed: '#33302f', bedTop: '#403a38', orb: '#f6efd2' }; }
		if (hour >= 5 && hour < 9) { return { sky: ['#a9d4ee', '#fbe3cd', '#ffeeda'], hills: ['#b9d8cf', '#9fcdb0'], grass: ['#a5d590', '#7dbb72'], bed: '#a77d5c', bedTop: '#bb906c', orb: '#ffd98a' }; }
		if (hour >= 17) { return { sky: ['#93b7e4', '#f7cbb4', '#ffe0bd'], hills: ['#aebfd2', '#97bea6'], grass: ['#9acb88', '#72ae6c'], bed: '#9c7355', bedTop: '#b18564', orb: '#ffb86b' }; }
		return { sky: ['#8fcdf3', '#c9e9fa', '#eff9f6'], hills: ['#b3dcd2', '#98cfa8'], grass: ['#a3d98d', '#74ba6d'], bed: '#a47a5a', bedTop: '#b98e6a', orb: '#ffe28c' };
	}
	function drawScene(ctx, W, H, lay, opt) {
		var c = skyOf(opt.hour, opt.night);
		var horizon = H * 0.34;
		var g = ctx.createLinearGradient(0, 0, 0, horizon + 20);
		g.addColorStop(0, c.sky[0]); g.addColorStop(0.65, c.sky[1]); g.addColorStop(1, c.sky[2]);
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, W, H);
		var r = rng(11);
		var i;
		var orbX = W * 0.86;
		var orbY = H * 0.13;
		if (opt.night) {
			for (i = 0; i < 46; i++) {
				ctx.globalAlpha = 0.25 + r() * 0.6;
				blob(ctx, r() * W, r() * horizon * 0.8, 0.5 + r() * 0.9, '#fff');
			}
			ctx.globalAlpha = 1;
		}
		var glow = ctx.createRadialGradient(orbX, orbY, 4, orbX, orbY, H * 0.3);
		glow.addColorStop(0, opt.night ? 'rgba(246,239,210,.28)' : 'rgba(255,236,170,.75)');
		glow.addColorStop(0.45, opt.night ? 'rgba(246,239,210,.08)' : 'rgba(255,236,170,.24)');
		glow.addColorStop(1, opt.night ? 'rgba(246,239,210,0)' : 'rgba(255,236,170,0)');
		ctx.fillStyle = glow;
		ctx.fillRect(orbX - H * 0.3, 0, H * 0.6, H * 0.45);
		blob(ctx, orbX, orbY, H * 0.045, c.orb);
		if (opt.night) { blob(ctx, orbX + H * 0.018, orbY - H * 0.012, H * 0.038, '#1b2445'); }
		else {
			for (i = 0; i < 3; i++) {
				var cx = W * [0.16, 0.45, 0.68][i];
				var cy = H * [0.12, 0.07, 0.17][i];
				var cs = H * [0.034, 0.024, 0.02][i];
				ctx.globalAlpha = 0.75;
				ctx.fillStyle = '#fff';
				ctx.beginPath();
				ctx.ellipse(cx, cy, cs * 2.6, cs * 0.72, 0, 0, TAU);
				ctx.ellipse(cx - cs * 0.7, cy - cs * 0.55, cs * 1.05, cs * 0.9, 0, 0, TAU);
				ctx.ellipse(cx + cs * 0.8, cy - cs * 0.4, cs * 0.85, cs * 0.7, 0, 0, TAU);
				ctx.fill();
				ctx.globalAlpha = 1;
			}
		}
		for (i = 0; i < 2; i++) {
			ctx.fillStyle = c.hills[i];
			ctx.beginPath();
			ctx.moveTo(0, H);
			for (var s = 0; s <= 24; s++) {
				var hx = s / 24 * W;
				ctx.lineTo(hx, horizon - H * [0.07, 0.015][i] - Math.sin(s / 24 * [5.2, 7.4][i] + [0.6, 2.2][i]) * H * [0.045, 0.028][i]);
			}
			ctx.lineTo(W, H);
			ctx.fill();
		}
		g = ctx.createLinearGradient(0, horizon, 0, H);
		g.addColorStop(0, c.grass[0]); g.addColorStop(1, c.grass[1]);
		ctx.fillStyle = g;
		ctx.beginPath();
		ctx.moveTo(0, horizon + H * 0.02);
		ctx.quadraticCurveTo(W / 2, horizon - H * 0.025, W, horizon + H * 0.02);
		ctx.lineTo(W, H); ctx.lineTo(0, H);
		ctx.fill();
		/* beds: one strip of soil per row; a very dense garden is a meadow instead */
		if (lay && lay.u >= 26) {
			lay.rows.forEach(function (row) {
				var bh = lay.u * row.scale * 0.11;
				var pad = Math.max(4, W * 0.012);
				[[c.bed, 0, bh], [c.bedTop, -bh * 0.28, bh * 0.66]].forEach(function (b) {
					ctx.fillStyle = b[0];
					ctx.beginPath();
					if (ctx.roundRect) { ctx.roundRect(pad, row.y - b[2] + b[1] + bh * 0.2, W - pad * 2, b[2] * 2, b[2]); } else { ctx.rect(pad, row.y - b[2] + b[1] + bh * 0.2, W - pad * 2, b[2] * 2); }
					ctx.fill();
				});
			});
		}
	}

	RC.gardenArt = {
		STAGES: STAGES, LIMITS: [FLOWER_FROM, BUSH_FROM, TREE_FROM],
		retrievability: retrievability, stateAt: stateAt, stageOf: stageOf, growth: growth, wilt: wilt, mood: mood,
		traits: traits, layout: layout, drawPlant: drawPlant, drawDrop: drawDrop, drawScene: drawScene
	};
})();
