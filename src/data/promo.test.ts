import test from 'node:test';
import assert from 'node:assert/strict';
import { liteMenuTag } from './promo.ts';

// Ending the campaign sets `PROMO_SLIDE` to `undefined`; the tag must follow it, whatever the slide is now.
test('the menu tags TBMQ Lite New while the bar announces it, and Beta once the campaign ends', () => {
	const lite = { href: '/product/lite/', hideUnder: [], lead: '', tail: '' };
	assert.equal(liteMenuTag(lite), 'New');
	assert.equal(liteMenuTag({ ...lite, href: '/pricing/' }), 'Beta');
	assert.equal(liteMenuTag(undefined), 'Beta');
});
