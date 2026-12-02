import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installSections } from './installationsHub.ts';

// The hub's TBMQ chips and the cards of the docs installation index are two hand-kept lists of the
// same guides. Nothing else ties them together, so this compares them: a guide added to or dropped
// from one list fails here until the other follows.

const INDEX = new URL('../content/_includes/docs/mqtt-broker/installation/index.mdx', import.meta.url);

/** The guide paths of the index's `<InstallOptionGrid items>` cards, e.g. `installation/docker`. */
const indexGuides = () =>
	[...readFileSync(INDEX, 'utf8').matchAll(/\{\s*path:\s*'(installation\/[^']+)'/g)].map((m) => m[1]!).sort();

/** The same paths from the hub's chips: `/docs/pe/installation/docker/` → `installation/docker`. */
const hubGuides = () => {
	const tbmq = installSections.find((section) => section.id === 'tbmq');
	assert.ok(tbmq?.options, 'the hub has a TBMQ section with options');
	return tbmq.options
		.flatMap((group) => group.items)
		.map((item) => item.href.replace(/^\/docs\/(pe\/)?/, '').replace(/\/$/, ''))
		.sort();
};

test('the index lists guides for the comparison to mean something', () => {
	assert.ok(indexGuides().length >= 10, `found ${indexGuides().length}`);
});

test('the installations hub and the docs installation index name the same TBMQ guides', () => {
	assert.deepEqual(hubGuides(), indexGuides());
});

test('every TBMQ chip opens the Professional guide, except the Community-only one, which says so', () => {
	const tbmq = installSections.find((section) => section.id === 'tbmq');
	for (const item of tbmq!.options!.flatMap((group) => group.items)) {
		if (item.href.startsWith('/docs/pe/')) continue;
		assert.equal(item.href, '/docs/installation/building-from-source/');
		assert.equal(item.note, '(Community Edition)');
	}
});

// A Lite chip picks the install guide's tab with a query parameter, `?setup=<id>`. It works only while a tab group of
// the guide reads that parameter (`urlParam`) and holds a tab with that id: without either, the chip quietly opens
// the remembered or the first tab.
test('every Lite chip opens a tab the Lite install guide has', () => {
	const guide = readFileSync(new URL('../content/docs/docs/lite/installation/index.mdx', import.meta.url), 'utf8');
	const lite = installSections.find((section) => section.id === 'tbmq-lite');
	const items = lite!.options!.flatMap((group) => group.items);
	assert.ok(items.length > 0, 'the hub has Lite chips');
	// Only the site's own `Tabs` and `TabItem` act on `urlParam` and a tab's `id`; Starlight's ignore both.
	for (const name of ['Tabs', 'TabItem']) {
		assert.match(
			guide,
			new RegExp(`^import ${name} from '(?:@components|~/components)/${name}\\.astro';?$`, 'm'),
			name
		);
	}
	for (const item of items) {
		const url = new URL(item.href, 'https://tbmq.io');
		const params = [...url.searchParams];
		assert.equal(params.length, 1, `${item.href} names one tab`);
		const [[param, id]] = params as [[string, string]];
		// The section the chip scrolls to: from its `##` heading to the next one.
		const section = guide.split(/^(?=## )/m).find((part) => {
			const title = part.match(/^## (.+)$/m)?.[1] ?? '';
			return `#${title.toLowerCase().replace(/\s+/g, '-')}` === url.hash;
		});
		assert.ok(section, `${item.href}: the guide has the section`);
		// A `<TabItem>` inside a `<Tabs urlParam>` group of that section, with no `</Tabs>` between them.
		const group = `<Tabs[^>]* urlParam="${param}"[^>]*>(?:(?!</Tabs>)[\\s\\S])*`;
		assert.match(section, new RegExp(`${group}<TabItem label="${item.label}"[^>]* id="${id}"`), item.href);
	}
});

// The Lite cards of the docs installation index carry the same `?setup=` links, so they must match the hub's chips,
// which the test above checks against the guide: a renamed tab id then fails here for the index too.
test('the docs installation index links the same Lite tabs as the hub', () => {
	const index = [...readFileSync(INDEX, 'utf8').matchAll(/\{\s*path:\s*'(\/docs\/lite\/installation\/[^']*)'/g)]
		.map((m) => m[1]!)
		.sort();
	const lite = installSections.find((section) => section.id === 'tbmq-lite');
	const hub = lite!
		.options!.flatMap((group) => group.items)
		.map((item) => item.href)
		.sort();
	assert.ok(index.length > 0, 'the index has Lite cards');
	assert.deepEqual(index, hub);
});
