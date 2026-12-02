import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
	BROKER_SUBLABEL,
	CONTAINERS,
	GLYPHS,
	MARK_PATH,
	PHONE_BELOW,
	PUBLISHERS,
	SUBSCRIBERS,
	horizontalVariant,
	minHeightFor,
	minWidthFor,
	pace,
	verticalVariant,
	visibilityCss,
} from './hero-cluster.ts';

test('data matches the approved mockup', () => {
	assert.deepEqual(
		PUBLISHERS.map((p) => p.label),
		['Sensors', 'Gateways', 'Vehicles', 'Meters']
	);
	assert.deepEqual(
		SUBSCRIBERS.map((s) => s.label),
		['Applications', 'Dashboards', 'Analytics']
	);
	assert.deepEqual(Object.keys(GLYPHS).sort(), [
		'analytics',
		'app',
		'dashboard',
		'gateway',
		'meter',
		'sensor',
		'vehicle',
	]);
	assert.ok(MARK_PATH.startsWith('M37.8721 19.4043'));
	assert.equal(BROKER_SUBLABEL, 'broker · masterless'); // a property of the cluster, not a fake live status
});

test('horizontal variant geometry', () => {
	const h = horizontalVariant();
	assert.deepEqual(h.box, { w: 720, h: 450 });
	assert.deepEqual(h.frame, { x: 190, y: 30, w: 340, h: 400, rx: 22 });
	assert.deepEqual(
		h.cards.map((c) => [c.x, c.y, c.w, c.h, c.rx]),
		[
			[230, 68, 260, 88, 14],
			[230, 186, 260, 88, 14],
			[230, 304, 260, 88, 14],
		]
	);
	assert.deepEqual(
		h.cards.map((c) => c.title),
		['TBMQ node 1', 'TBMQ node 2', 'TBMQ node 3']
	);
	assert.deepEqual(
		h.clients.map((c) => [c.x, c.y]),
		[
			[62, 80],
			[62, 180],
			[62, 280],
			[62, 380],
			[658, 120],
			[658, 230],
			[658, 340],
		]
	);
	assert.equal(h.lanes.length, 7);
	assert.equal(h.lanes[0].d, 'M86 80C158 80 158 98 230 98'); // publisher 0 → node 1
	assert.equal(h.lanes[2].d, 'M86 280C158 280 158 244 230 244'); // publisher 2 → node 2 (wiring [0,1,1,2])
	assert.equal(h.lanes[4].d, 'M490 112C562 112 562 120 634 120'); // node 1 → subscriber 0
	assert.deepEqual(h.peers, ['M290 156V186M430 156V186', 'M290 274V304M430 274V304']);
	assert.deepEqual(h.text, { title: 18, sub: 12.5, label: 13, caption: 12.5, tag: 12.5 });
});

test('vertical variant geometry', () => {
	const v = verticalVariant();
	assert.deepEqual(v.box, { w: 360, h: 525 });
	assert.deepEqual(v.frame, { x: 28, y: 136, w: 304, h: 252, rx: 18 });
	assert.deepEqual(
		v.cards.map((c) => [c.x, c.y, c.w, c.h]),
		[
			[60, 158, 240, 60],
			[60, 232, 240, 60],
			[60, 306, 240, 60],
		]
	);
	assert.deepEqual(
		v.clients.map((c) => [c.x, c.y]),
		[
			[60, 54],
			[140, 54],
			[220, 54],
			[300, 54],
			[90, 454],
			[180, 454],
			[270, 454],
		]
	);
	assert.equal(v.lanes.length, 7);
	assert.deepEqual(v.tag, { x: 118, y: 125, w: 124, h: 22, rx: 11, tx: 180, ty: 140 }); // centred on the frame's top edge
	assert.deepEqual(
		v.lanes.slice(0, 4).map((l) => l.d),
		[
			'M60 96C60 116 70 116 70 136',
			'M140 96C140 116 102 116 102 136',
			'M220 96C220 116 258 116 258 136',
			'M300 96C300 116 290 116 290 136',
		]
	); // from under each label to ports in pairs either side of the tag
	assert.deepEqual(v.peers, []);
	assert.deepEqual(
		v.captions.map((c) => [c.text, c.x, c.y]),
		[
			['PUBLISHERS', 180, 16],
			['SUBSCRIBERS', 180, 513],
		]
	);
	assert.deepEqual(v.text, { title: 18, sub: 11, label: 11, caption: 11, tag: 12 }); // tag 12 holds the floor down to a 300 px render
});

test('everything lies inside its box', () => {
	for (const v of [horizontalVariant(), verticalVariant()]) {
		for (const c of v.clients) {
			assert.ok(
				c.x - c.r >= 0 && c.x + c.r <= v.box.w && c.y - c.r >= 0 && c.y + c.r <= v.box.h,
				`${v.key} ${c.label}`
			);
		}
		for (const r of [v.frame, ...v.cards])
			assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= v.box.w && r.y + r.h <= v.box.h);
		assert.ok(v.tag.y >= 0);
	}
	const h = horizontalVariant();
	assert.equal(h.labelDy, 44); // labels sit this far below the node centre
	for (const v of [h, verticalVariant()]) {
		const labelDy = v.labelDy ?? Number.NaN;
		for (const c of v.clients) assert.ok(c.y + labelDy + 4 <= v.box.h, `${v.key} label baseline + descent`);
		for (const c of v.captions) assert.ok(c.y + 4 <= v.box.h && c.y - 10 >= 0, `${v.key} ${c.text}`);
	}
});

/** Points along a lane, a single cubic `M x0 y0 C x1 y1 x2 y2 x3 y3`. */
function lanePoints(d: string, steps = 64): [number, number][] {
	const n = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
	assert.equal(n.length, 8, d);
	return Array.from({ length: steps + 1 }, (_, i) => {
		const t = i / steps;
		const u = 1 - t;
		const b = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
		return [0, 1].map((axis) => b.reduce((sum, weight, k) => sum + weight * n[2 * k + axis], 0)) as [number, number];
	});
}

test('no lane runs under the cluster tag', () => {
	// The tag is opaque and drawn over the lanes, so a lane under it would hide its pulse.
	for (const v of [horizontalVariant(), verticalVariant()]) {
		const { x, y, w, h } = v.tag;
		v.lanes.forEach((lane, i) => {
			for (const [px, py] of lanePoints(lane.d)) {
				assert.ok(
					px < x || px > x + w || py < y || py > y + h,
					`${v.key} lane ${i} passes under the tag at (${px.toFixed(1)}, ${py.toFixed(1)})`
				);
			}
		});
	}
});

test('label floor thresholds derive from the data', () => {
	const h = horizontalVariant().box;
	assert.equal(minWidthFor(h, 18), 400);
	assert.equal(minWidthFor(h, 13), 554);
	assert.equal(minWidthFor(h, 12.5), 576);
	assert.equal(minHeightFor(h, 18), 250);
	const v = verticalVariant().box;
	assert.equal(minWidthFor(v, 18), 200);
	assert.equal(minWidthFor(v, 12), 300);
	assert.equal(minWidthFor(v, 11), 328);
});

test('visibilityCss emits defaults, swaps and floors', () => {
	const css = visibilityCss(horizontalVariant(), verticalVariant());
	const swap = '{.hero-cluster__h{display:none}.hero-cluster__v{display:block}}';
	assert.ok(
		css.startsWith(
			'.hero-cluster{container:hero-cluster/inline-size}' +
				'.hero-cluster__h{container:hero-cluster-h/inline-size}' +
				'.hero-cluster__v{container:hero-cluster-v/inline-size}' +
				'.hero-cluster__v{display:none}'
		)
	);
	assert.ok(css.includes(`@media (width < 600px)${swap}`));
	assert.ok(css.includes(`@container hero-cluster (width < 400px)${swap}`));
	assert.ok(css.includes(`@container hero-panel (height < 250px)${swap}`));
	assert.ok(css.includes('@container hero-cluster-h (width < 554px){.hero-cluster__h .lbl{display:none}}'));
	assert.ok(css.includes('@container hero-cluster-h (width < 576px){.hero-cluster__h .card-sub{display:none}}'));
	assert.ok(css.includes('@container hero-cluster-h (width < 576px){.hero-cluster__h .cap{display:none}}'));
	assert.ok(css.includes('@container hero-cluster-h (width < 576px){.hero-cluster__h .tag{display:none}}'));
	assert.ok(css.includes('@container hero-cluster-v (width < 328px){.hero-cluster__v .lbl{display:none}}'));
	assert.ok(css.includes('@container hero-cluster-v (width < 328px){.hero-cluster__v .card-sub{display:none}}'));
	assert.ok(css.includes('@container hero-cluster-v (width < 328px){.hero-cluster__v .cap{display:none}}'));
	assert.ok(css.includes('@container hero-cluster-v (width < 300px){.hero-cluster__v .tag{display:none}}'));
	assert.ok(!css.includes('.card-title{display:none}'));
});

test('Hero.astro keeps the phone breakpoint and the panel container the visual relies on', () => {
	// Hero.astro is ported from upstream and its breakpoints arrive by cherry-pick; the generated swap and
	// the panel-height query only work while they match `PHONE_BELOW` and `CONTAINERS.panel`.
	const hero = readFileSync(new URL('../Landing/Hero.astro', import.meta.url), 'utf8');
	const media = hero.match(/@media[^{]*/g) ?? [];
	const widths = (bound: 'max' | 'min') =>
		new Set(
			media.flatMap((m) => [...m.matchAll(new RegExp(`${bound}-width: (\\d+)px`, 'g'))].map((x) => Number(x[1])))
		);
	assert.deepEqual(widths('max'), new Set([PHONE_BELOW - 1]));
	assert.deepEqual(widths('min'), new Set([PHONE_BELOW]));
	assert.ok(hero.includes(`container: ${CONTAINERS.panel} / size;`));
});

test('card titles re-centre when the status line hides', () => {
	const h = horizontalVariant();
	const v = verticalVariant();
	assert.deepEqual(h.inner.title, { dx: 70, dy: -3, soloDy: 6 });
	assert.deepEqual(v.inner.title, { dx: 58, dy: -3, soloDy: 6 });
	const css = visibilityCss(h, v);
	assert.ok(
		css.includes('@container hero-cluster-h (width < 576px){.hero-cluster__h .card-title{transform:translateY(9px)}}')
	);
	assert.ok(
		css.includes('@container hero-cluster-v (width < 328px){.hero-cluster__v .card-title{transform:translateY(9px)}}')
	);
});

test('pace is deterministic and staggered', () => {
	assert.deepEqual(pace(0), { dur: 3.1, delay: -0.01 });
	assert.deepEqual(pace(1), { dur: 3.7, delay: -1.28 });
	assert.deepEqual(pace(5), { dur: 3.1, delay: -0.16 }); // (5*1.27) % 3.1 = 0.15, +0.01
});
