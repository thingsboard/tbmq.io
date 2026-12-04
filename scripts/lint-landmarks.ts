/**
 * Checks three invariants that are invisible when broken — the page builds,
 * typechecks, lints and visually renders fine — in the built output.
 *
 * One <main> per page: docs pages get theirs from Starlight, while marketing
 * pages are standalone documents here (not <StarlightPage>, as on thingsboard.io),
 * so each page or its layout declares its own. Pages get copied from older
 * templates, which is how nineteen of them had none before this check existed.
 *
 * Table integrity on the marketing pages listed in TABLE_PAGES: every table
 * has a caption, no cell is empty (a screen reader or a text extraction reads
 * nothing where the eye sees an icon), and no cell is self-closed (the source
 * of the "Stray end tag" validator error). Scoped to marketing pages — docs
 * tables are Markdown-authored and out of scope.
 *
 * Attribution on sign-up links: every page with the site chrome that links to
 * a License Portal sign-up entry loads the script of UtmTracker.astro,
 * which adds the visitor's campaign to those links. The tag sits in each of the
 * three document shells (starlight/SkipLink.astro, BaseLayout, LegalLayout).
 *
 * Usage:
 *   pnpm lint:landmarks          (after a build)
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { isSignUpLink } from '../src/util/sign-up-links.ts';

const ROOT = 'dist';

/** Pages whose tables are held to the caption/no-empty-cell contract; '' is the homepage.
 *  allowEmpty grants a page a ceiling of intentionally blank cells. */
const TABLE_PAGES: { page: string; allowEmpty?: number }[] = [{ page: '' }];

const HTTPS_HREF = /href="(https:\/\/[^"]+)"/g;

/** True when the page has a link UtmTracker.astro patches. Both use the one rule in
 *  sign-up-links.ts, so a new sign-up host reaches the script and this check together. */
function hasSignUpLink(html: string): boolean {
	for (const [, href] of html.matchAll(HTTPS_HREF)) {
		if (URL.canParse(href) && isSignUpLink(new URL(href))) return true;
	}
	return false;
}

/** How Astro names the bundled script of UtmTracker.astro in a built page. */
const UTM_SCRIPT = 'UtmTracker.astro_astro_type_script';

function walkHtml(dir: string): string[] {
	const files: string[] = [];
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const fullPath = join(dir, entry.name);
		if (entry.isDirectory()) files.push(...walkHtml(fullPath));
		else if (entry.name.endsWith('.html')) files.push(fullPath);
	}
	return files;
}

/** Comments can legally contain "<main", so they never count. */
const stripComments = (html: string): string => html.replace(/<!--[\s\S]*?-->/g, '');

/** So can an inline script: OpenContentLinksInNewTab.astro names it in a comment. */
const stripScripts = (html: string): string => html.replace(/<script\b[\s\S]*?<\/script>/g, '');

const cellText = (cell: string): string =>
	cell
		.replace(/<[^>]+>/g, ' ')
		.replace(/&nbsp;/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

let hasErrors = false;
const fail = (msg: string): void => {
	console.error(msg);
	hasErrors = true;
};

try {
	statSync(ROOT);
} catch {
	console.error(`No ${ROOT}/ directory — run a build first.`);
	process.exit(1);
}

// ── one <main> per page ─────────────────────────────────────────────────────
const pages = walkHtml(ROOT);
let mainOk = 0;
let stubs = 0;
let signUpPages = 0;
const noAttribution: string[] = [];
for (const page of pages) {
	const html = stripComments(readFileSync(page, 'utf-8'));
	// Astro emits redirect entries as bare meta-refresh stubs with no layout —
	// not pages anyone lands on in production (the edge 301 wins), so exempt.
	if (html.includes('<meta http-equiv="refresh"')) {
		stubs += 1;
		continue;
	}
	const mains = stripScripts(html).match(/<main[\s>]/g)?.length ?? 0;
	if (mains === 1) mainOk += 1;
	else fail(`${relative(ROOT, page)}: ${mains} <main> landmarks (want exactly 1)`);

	if (hasSignUpLink(html)) {
		signUpPages += 1;
		if (!html.includes(UTM_SCRIPT)) noAttribution.push(relative(ROOT, page));
	}
}

// ── attribution on sign-up links ────────────────────────────────────────────
if (noAttribution.length > 0) {
	fail(
		`${noAttribution.length} of ${signUpPages} page(s) with a sign-up link do not load the UTM script, ` +
			`e.g. ${noAttribution.slice(0, 5).join(', ')}` +
			(noAttribution.length === signUpPages ? ' — none does, so the script may be built under a new name' : '')
	);
}

// ── table integrity on the marketing pages ──────────────────────────────────
for (const { page: path, allowEmpty = 0 } of TABLE_PAGES) {
	const page = path || 'homepage';
	const file = join(ROOT, path, 'index.html');
	let html: string;
	try {
		html = stripComments(readFileSync(file, 'utf-8'));
	} catch {
		fail(`${page}: missing from the build — page renamed, or the list above is stale`);
		continue;
	}

	const selfClosed = html.match(/<t[dh][^>]*\/>/g)?.length ?? 0;
	if (selfClosed > 0) fail(`${page}: ${selfClosed} self-closing <td/>/<th/> cell(s)`);

	const tables = html.match(/<table[\s\S]*?<\/table>/g) ?? [];
	if (tables.length === 0) {
		fail(`${page}: no tables found — page restructured, or the list above is stale`);
		continue;
	}

	let empty = 0;
	for (const [i, table] of tables.entries()) {
		const caption = table.match(/<caption[^>]*>([\s\S]*?)<\/caption>/);
		if (!caption || !cellText(caption[1])) {
			fail(`${page}: table ${i + 1} of ${tables.length} has no caption text`);
		}
		for (const cell of table.match(/<(?:td|th)\b[^>]*>[\s\S]*?<\/(?:td|th)>/g) ?? []) {
			if (!cellText(cell)) empty += 1;
		}
	}
	if (empty > allowEmpty) {
		fail(
			`${page}: ${empty} empty cell(s)` +
				(allowEmpty ? ` — ${allowEmpty} are allowed for the timeline` : '') +
				`; a cell must carry its value as text, visible or visually hidden`
		);
	}
}

if (hasErrors) {
	console.error(`
Error: the invariant(s) above no longer hold. A second <main> usually means a
page declares one inside a layout that already has it (BlogLayout does); none
means a marketing page lost its own. An empty cell usually means an
icon lost its visually hidden text — add a
<span class="visually-hidden"> beside the icon. A sign-up link without
the UTM script usually means <UtmTracker /> left starlight/SkipLink.astro,
BaseLayout or LegalLayout.`);
	process.exit(1);
}

console.log(
	`✓ one <main> on ${mainOk}/${pages.length - stubs} pages (${stubs} redirect stubs exempt); ` +
		`table contract holds on ${TABLE_PAGES.length} marketing pages; ` +
		`the UTM script is on all ${signUpPages} pages with a sign-up link.`
);
