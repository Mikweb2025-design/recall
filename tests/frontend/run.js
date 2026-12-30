#!/usr/bin/env node
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Pure browser code without a browser: node tests/frontend/run.js
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const js = (f) => fs.readFileSync(path.join(__dirname, '..', '..', 'js', f), 'utf8');
const win = { RC: {} };
const box = vm.createContext({ window: win, Math, console });
vm.runInContext(js('rc-garden-art.js'), box);
const A = win.RC.gardenArt;
const curve = { factor: 19 / 81, decay: -0.5 };
const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b} ± ${d}`);
const plain = (v) => JSON.parse(JSON.stringify(v));
const plant = (o) => Object.assign({ id: 1, seed: false, stability: 10, age: 0, lapses: 0, plan: [] }, o);

const tests = {
	'the curve matches the server: 90 % when stability days have passed'() {
		near(A.retrievability(10, 10, curve), 0.9, 1e-9);
		assert.strictEqual(A.retrievability(5, 0, curve), 0);
	},
	'stop mode ignores the plan, tend mode follows it, today is equal'() {
		const p = plant({ age: 3, plan: [[1, 0, 25, 1], [26, 25.4, 80, 1]] });
		assert.deepStrictEqual(plain(A.stateAt(p, 0, 'stop', curve)), plain(A.stateAt(p, 0, 'tend', curve)));
		assert.strictEqual(A.stateAt(p, 30, 'stop', curve).stability, 10);
		assert.strictEqual(A.stateAt(p, 1, 'tend', curve).stability, 25);
		assert.strictEqual(A.stateAt(p, 25, 'tend', curve).stability, 25);
		assert.strictEqual(A.stateAt(p, 26, 'tend', curve).stability, 80);
		near(A.stateAt(p, 26, 'tend', curve).r, A.retrievability(0.6, 80, curve), 1e-9);
	},
	'a seed stays a seed until its first review'() {
		const p = plant({ seed: true, stability: 0, plan: [[3, 2, 2.3, 1]] });
		assert.ok(A.stateAt(p, 90, 'stop', curve).seed);
		assert.ok(A.stateAt(p, 2, 'tend', curve).seed);
		assert.strictEqual(A.stateAt(p, 3, 'tend', curve).stage, 1);
	},
	'stages and wilting'() {
		assert.deepStrictEqual([0, 0.1, 3.99, 4, 20.9, 21, 89, 90, 9999].map(A.stageOf), [0, 1, 1, 2, 2, 3, 3, 4, 4]);
		assert.strictEqual(A.wilt(1), 0);
		assert.strictEqual(A.wilt(0.1), 1);
		assert.ok(A.wilt(0.8) < A.wilt(0.6));
		assert.deepStrictEqual([1, 0.9, 0.89, 0.6, 0.3].map(A.mood), ['fresh', 'fresh', 'thirsty', 'droopy', 'withered']);
		[0, 0.01, 4, 21, 90, 1e6].forEach((s) => assert.ok(A.growth(s) >= 0 && A.growth(s) <= 1));
	},
	'a card keeps its look, neighbours differ'() {
		assert.deepStrictEqual(plain(A.traits(42)), plain(A.traits(42)));
		const kinds = new Set();
		for (let i = 1; i <= 60; i++) { kinds.add(A.traits(i).bloom); }
		assert.ok(kinds.size >= 7, 'species are mixed for consecutive ids: ' + kinds.size);
	},
	'every garden size fits the canvas'() {
		[[1000, 460], [358, 376]].forEach(([W, H]) => {
			[0, 1, 2, 5, 13, 60, 400, 2000, 3000].forEach((n) => {
				const list = Array.from({ length: n }, (_, i) => ({ traits: A.traits(i + 1) }));
				const lay = A.layout(list, W, H);
				assert.strictEqual(lay.spots.length, n);
				assert.strictEqual(lay.rows.reduce((s, r) => s + r.count, 0), n);
				lay.spots.forEach((s) => assert.ok(s.x > 0 && s.x < W && s.y > H * 0.3 && s.y < H && s.u > 3, `${n}: ${JSON.stringify(s)}`));
			});
		});
	},
	'memory clock: the dial geometry and its three languages'() {
		const w = { RC: { core: {} } };
		vm.runInContext(js('rc-clock.js'), vm.createContext({ window: w, Math }));
		const P = w.RC.clock._pure;
		assert.deepStrictEqual(plain([P.point(220, 100, 0), P.point(220, 100, 6), P.point(220, 100, 12)]), [[220, 120], [320, 220], [220, 320]]);
		assert.strictEqual(P.span(23, 1), '23:00–01:00');
		assert.deepStrictEqual(plain([6.6, -6.6, 0.2].map(P.signed)), ['+7', '−7', '±0']);
		assert.deepStrictEqual(plain([P.reach(99, 48), P.reach(-99, 48), P.reach(0, 48), P.reach(-0.1, 48)]), [48, -48, 3, -3]);
		assert.strictEqual(P.reach(4, 48, 8), 24);
		assert.ok(P.weight(1) < P.weight(10) && P.weight(500) === 1);
		assert.ok(!/NaN/.test(P.sector(220, 76, 180, 21, 6)));
		Object.entries(w.RC.clock.TT).forEach(([k, row]) => {
			assert.strictEqual(row.length, 3, k);
			const marks = row.map((s) => { assert.ok(s, k); return (s.match(/\{\w+\}/g) || []).sort().join(); });
			assert.ok(marks[0] === marks[1] && marks[1] === marks[2], k + ': ' + marks.join(' / '));
		});
	},
	'reading lens: recall of terms, warm-up order, escaped page, three languages'() {
		const w = { RC: { core: {}, esc: (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;') } };
		vm.runInContext(js('rc-lens.js'), vm.createContext({ window: w, Math }));
		const P = w.RC.lens._pure;
		const curve = { factor: 19 / 81, decay: -0.5 };
		const term = (card, days, stability) => ({ card, stability, last: days === null ? null : 1000000 - days * 86400 });
		const d = { curve, now: 1000000, terms: [term(1, 10, 10), term(2, null, null), term(3, 100, 5), term(1, 10, 10), term(4, 0, 50)] };
		assert.strictEqual(+P.chance(d.terms[0], curve, d.now, 0).toFixed(2), 0.9);
		assert.ok(P.chance(d.terms[0], curve, d.now, 90) < 0.9);
		assert.strictEqual(P.chance(d.terms[1], curve, d.now, 0), null);
		assert.deepStrictEqual(plain([null, 0.95, 0.8, 0.3].map(P.level)), ['new', 'solid', 'fading', 'faint']);
		assert.strictEqual(P.tally({ curve, now: 0, terms: [] }, 0).pct, 0);
		assert.strictEqual(P.tally(d, 0).new, 1);
		assert.deepStrictEqual(plain(P.weak(d).filter((i) => i === 2 || i === 1)), [2, 1]);
		assert.ok(!P.weak(d).includes(4));
		assert.ok(!P.pageHtml({ parts: ['<img>', { t: '<b>', i: 0 }] }).includes('<img'));
		Object.entries(w.RC.lens.TT).forEach(([k, row]) => {
			assert.strictEqual(row.length, 3, k);
			const marks = row.map((s) => { assert.ok(s, k); return (s.match(/\{\w+\}/g) || []).sort().join(); });
			assert.ok(marks[0] === marks[1] && marks[1] === marks[2], k + ': ' + marks.join(' / '));
		});
	},
	'twin cards: lit letters, duel order, escaped stage, three languages'() {
		const w = { RC: { core: {}, icon: () => '', esc: (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;') } };
		vm.runInContext(js('rc-twins.js'), vm.createContext({ window: w, Math }));
		const P = w.RC.twins._pure;
		assert.strictEqual(P.lit('australia', ['austria']).replace(/<[^>]+>/g, ''), 'australia');
		assert.strictEqual(Array.from(P.lit('australia', ['austria']).match(/<b>(.*?)<\/b>/g).join('').replace(/<\/?b>/g, '')).length, 2);
		assert.ok(P.lit('affect', ['effect']).startsWith('<b>a</b>ff'));
		assert.ok(P.lit('pero', ['perro']).includes('<i aria-hidden="true"></i>'));
		assert.strictEqual(P.lit('same', ['same']), 'same');
		assert.strictEqual(P.lit('', ['']), '');
		assert.ok(!P.lit('<img>', ['<b>']).includes('<img'));
		for (const n of [2, 3, 4]) {
			let seed = n;
			const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
			for (let k = 0; k < 50; k++) {
				const q = P.deal(n, rand);
				assert.strictEqual(q.length, n === 2 ? 6 : n * 2);
				assert.ok(q.every((x, i) => i === 0 || x !== q[i - 1]), q.join());
				assert.ok(Array.from({ length: n }, (x, i) => q.filter((v) => v === i).length).every((c) => c >= 2));
			}
		}
		const card = (id, word) => ({ id, word, q: '<q>', a: '<a>', recall: null, lapses: 0 });
		const g = { deck: 1, title: '<t>', edit: true, side: 'a', status: 'ahead', cards: [card(1, 'pero'), card(2, 'perro')] };
		assert.ok(!/<(q|a|t)>/.test(P.stageHtml(g) + P.tileHtml(g, 0, true)));
		Object.entries(w.RC.twins.TT).forEach(([k, row]) => {
			assert.strictEqual(row.length, 3, k);
			const marks = row.map((s) => { assert.ok(s, k); return (s.match(/\{\w+\}/g) || []).sort().join(); });
			assert.ok(marks[0] === marks[1] && marks[1] === marks[2], k + ': ' + marks.join(' / '));
		});
	},
	'blank page: matching, outcome, rescue order, layout, three languages'() {
		const w = { RC: { core: {}, icon: () => '', esc: (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;') } };
		vm.runInContext(js('rc-blank.js'), vm.createContext({ window: w, Math }));
		const P = w.RC.blank._pure;
		const card = (id, terms, recall = null) => ({ id, q: '<q>', a: '<a>', terms, recall, lapses: 0 });
		const find = P.matcher([card(1, [['müller']]), card(2, [['new', 'york']]), card(3, [['affect']]), card(4, [['effect']]), card(5, [['1789']]), card(6, [['photosynthese']]), card(7, [['gatto']])]);
		const ids = (t) => plain([...find(t).keys()].sort((a, b) => a - b));
		assert.deepStrictEqual(ids(''), []);
		assert.deepStrictEqual(ids('Mueller, MÜLLER'), [1]);
		assert.deepStrictEqual(ids('New York'), [2]);
		assert.deepStrictEqual(ids('new-york'), [2]);
		assert.deepStrictEqual(ids('new. York'), []);
		assert.deepStrictEqual(ids('effect'), [4]);
		assert.deepStrictEqual(ids('1788 17890'), []);
		assert.deepStrictEqual(ids('Fotosynthese Photosynthse'), [6]);
		assert.deepStrictEqual(ids('gatti'), [7]);
		assert.strictEqual(find('photosyntese').get(6).near, true);
		assert.strictEqual(find('photosyntese photosynthese').get(6).near, false);
		assert.strictEqual(P.matcher([])('x').size, 0);
		assert.ok(P.oneEdit('abcdefg', 'abcdfeg') && !P.oneEdit('abcdefg', 'abcde'));

		const cards = [card(1, [['a']], 0.95), card(2, [['b']], 0.5), card(3, [['c']]), card(4, [['d']], 0.97), card(5, [], 0.6), card(6, [['e']], 0.99)];
		const found = new Map([[1, {}], [2, {}], [6, {}]]);
		const o = P.outcome(cards, found, { 5: true }, { 6: true });
		assert.deepStrictEqual(plain(o.cat), { 1: 'got', 2: 'surprise', 3: 'missed', 4: 'blind', 5: 'surprise', 6: 'hint' });
		assert.strictEqual(o.got, 3);
		assert.strictEqual(o.self, 1);
		assert.strictEqual(o.expected, 4);
		assert.strictEqual(o.reviewed, 5);
		assert.deepStrictEqual(plain(P.rescueQueue(cards, o.cat).map((c) => c.id)), [4, 3]);
		assert.strictEqual(P.rescueQueue(Array.from({ length: 30 }, (x, i) => card(i, [])), Object.fromEntries(Array.from({ length: 30 }, (x, i) => [i, 'missed']))).length, 10);
		assert.strictEqual(P.sparkCard(cards, found, {}).id, 4);
		assert.strictEqual(P.sparkCard([card(1, [])], new Map(), {}), null);
		assert.strictEqual(P.mask(['paris']), 'P · · · ·');
		for (const n of [1, 8, 16, 17, 200, 1200]) {
			const l = P.layout(n);
			assert.strictEqual(l.p.length, n);
			assert.ok(l.p.every(([x, y]) => x - l.r >= 0 && x + l.r <= 100 && y - l.r >= 0 && y + l.r <= 100), 'inside ' + n);
			let min = 999;
			for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) min = Math.min(min, Math.hypot(l.p[i][0] - l.p[j][0], l.p[i][1] - l.p[j][1]));
			assert.ok(n < 2 || min >= 2 * l.r, 'no overlap ' + n + ' ' + min + ' ' + l.r);
		}
		assert.ok(!/<(q|a)>/.test(P.itemHtml(cards[0], 'blind', { deck: 1, edit: true }, {})));
		Object.entries(w.RC.blank.TT).forEach(([k, row]) => {
			assert.strictEqual(row.length, 3, k);
			const marks = row.map((s) => { assert.ok(s, k); return (s.match(/\{\w+\}/g) || []).sort().join(); });
			assert.ok(marks[0] === marks[1] && marks[1] === marks[2], k + ': ' + marks.join(' / '));
		});
	},
	'three languages with the same placeholders'() {
		const w = { RC: { core: {}, gardenArt: A } };
		vm.runInContext(js('rc-garden.js'), vm.createContext({ window: w }));
		Object.entries(w.RC.garden.TT).forEach(([k, row]) => {
			assert.strictEqual(row.length, 3, k);
			const marks = row.map((s) => { assert.ok(s, k); return (s.match(/\{\w+\}/g) || []).sort().join(); });
			assert.ok(marks[0] === marks[1] && marks[1] === marks[2], k + ': ' + marks.join(' / '));
		});
	}
};

let failed = 0;
for (const [name, fn] of Object.entries(tests)) {
	try { fn(); console.log('  ✓ ' + name); } catch (e) { failed++; console.log('  ✗ ' + name + '\n      ' + e.message); }
}
console.log(`${Object.keys(tests).length} tests, ${failed} failed`);
process.exit(failed ? 1 : 0);
