import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// `layers.ts` is upstream's apart from the `data-dropdown` exception, so a cherry-pick conflict resolved
// by taking upstream's side would drop it without a sound: the docs product list would then count as a
// layer over the page and block the edge swipes and Ctrl K. Read as text: `layers.ts` imports
// `@util/scroll-lock`, which imports a `.css` file that `node --test` cannot load.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('layerOver() skips a popover marked data-dropdown, and the docs product list is marked', () => {
	const layers = read('./layers.ts');
	assert.match(layers, /const COVERING_POPOVER = ':popover-open:not\(\[data-dropdown\]\)';/);
	assert.match(layers, /document\.querySelector\(COVERING_POPOVER\)/);
	assert.match(
		read('../components/VersionSwitcher.astro'),
		/id="ps-variants"[^>]*\bpopover="manual"[^>]*\bdata-dropdown\b/
	);
});
