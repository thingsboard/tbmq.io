import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MENU_ENTRIES, MENU_SECTIONS, currentMark, inSection, isHere } from './menu-model.ts';
import { MENU_SECTION_PROMOS } from '../../data/menu-featured.ts';
import { PROMO_SLIDE, liteMenuTag } from '../../data/promo.ts';

const section = (id: string) => MENU_SECTIONS.find((s) => s.sub.id === id)!.sub;
const hrefs = (id: string) => section(id).groups.flatMap((g) => g.items.map((i) => i.href));

test('the menu row, in order', () => {
	assert.deepEqual(
		MENU_ENTRIES.map((e) => e.item.label),
		['Products', 'Live Demo', 'Performance', 'Company', 'Learn', 'Docs', 'Blog', 'Pricing']
	);
	assert.deepEqual(
		MENU_SECTIONS.map((s) => s.sub.id),
		['nav-products', 'nav-company', 'nav-learn', 'nav-docs']
	);
});

// `New` while the banner announces TBMQ Lite; `Beta` again after it, until the first release.
test('Products and Docs list both products, Lite tagged by the banner', () => {
	// From the slide itself, not `LITE_MENU_TAG`, which the menu reads too: a literal there would still pass.
	const liteTag = liteMenuTag(PROMO_SLIDE);
	assert.deepEqual(hrefs('nav-products'), ['/product/', '/product/lite/']);
	assert.deepEqual(hrefs('nav-docs'), ['/docs/pe/', '/docs/lite/']);
	for (const id of ['nav-products', 'nav-docs']) {
		const [tbmq, lite] = section(id).groups[0]!.items;
		assert.deepEqual([tbmq!.badge, tbmq!.tag, lite!.badge, lite!.tag], ['tbmq', undefined, 'tbmq-lite', liteTag]);
	}
});

test('only Products has a promo row, ending on the live demo', () => {
	assert.deepEqual(
		MENU_SECTION_PROMOS['nav-products']!.map((p) => [p.href, !!p.featured]),
		[
			['/pricing/', false],
			['/installations/', false],
			['/live-demo/', true],
		]
	);
	assert.deepEqual(Object.keys(MENU_SECTION_PROMOS), ['nav-products']);
	// A promo row keyed by a section that does not exist would never render.
	for (const id of Object.keys(MENU_SECTION_PROMOS)) assert.ok(section(id), id);
});

test('Products is current on the product pages and the installations hub', () => {
	for (const p of ['/product/', '/product/lite/', '/product/privacy-policy/', '/installations/'])
		assert.equal(inSection(p, section('nav-products')), true, p);
	for (const p of ['/pricing/', '/live-demo/', '/docs/lite/', '/'])
		assert.equal(inSection(p, section('nav-products')), false, p);
});

test('Docs is current on every docs page, Lite included', () => {
	for (const p of ['/docs/', '/docs/pe/security/overview/', '/docs/lite/installation/config/', '/docs/search/'])
		assert.equal(inSection(p, section('nav-docs')), true, p);
});

test('Learn is current on every guide, Company below its own links only', () => {
	assert.equal(inSection('/mqtt/', section('nav-learn')), true);
	assert.equal(inSection('/mqtt/qos/', section('nav-learn')), true);
	// A guide the section does not list.
	assert.equal(inSection('/mqtt/flow-control/', section('nav-learn')), true);
	assert.equal(inSection('/contact-us/', section('nav-company')), true);
	assert.equal(inSection('/contact-us-thanks/', section('nav-company')), false);
});

test('no page marks two sections', () => {
	for (const p of [
		'/',
		'/product/lite/',
		'/installations/',
		'/docs/lite/',
		'/mqtt/qos/',
		'/contact-us/',
		'/pricing/',
		'/blog/x/',
	])
		assert.ok(MENU_SECTIONS.filter((s) => inSection(p, s.sub)).length <= 1, p);
});

test('a row link is the current page only on its own page', () => {
	assert.equal(currentMark('/blog/', '/blog/'), 'page');
	assert.equal(currentMark('/blog/some-post/', '/blog/'), 'true');
	assert.equal(currentMark('/pricing/', '/blog/'), undefined);
	assert.equal(currentMark('/', '/'), undefined);
	assert.equal(currentMark('/blog/', undefined), undefined);
});

test('plain links and their analytics ids', () => {
	const byLabel = Object.fromEntries(MENU_ENTRIES.map((e) => [e.item.label, e.item]));
	assert.deepEqual(
		[byLabel['Pricing']!.href, byLabel['Pricing']!.id, byLabel['Pricing']!.linkClass],
		['/pricing/', 'Menu_Pricing', 'gtm_button']
	);
	assert.deepEqual([byLabel['Blog']!.href, byLabel['Blog']!.id], ['/blog/', 'blog-link']);
	assert.equal(byLabel['Learn']!.href, undefined);
	// The guides hub is the link under Learn's list, and keeps the id the hub link always had.
	const [guides] = section('nav-learn').groups;
	assert.deepEqual([guides!.more!.href, guides!.more!.id], ['/mqtt/', 'learn-link']);
	assert.equal(isHere('/pricing/', '/pricing/'), true);
	assert.equal(isHere('/pricing/', '/'), false);
});

// The components are upstream's apart from their `aria-current` marks, so a cherry-pick that takes
// upstream's side would drop the marks with nothing else failing. Read as text: `node --test` can't load
// `.astro` files.
test('the row and the sheet mark the current page and section with currentMark() and inSection()', () => {
	for (const file of ['SiteMenu.astro', 'SiteMenuSheet.astro']) {
		const source = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
		assert.match(source, /aria-current=\{currentMark\(pathname, item\.href\)\}/, file);
		assert.match(source, /aria-current=\{inSection\(pathname, sub\) \? 'true' : undefined\}/, file);
	}
});
