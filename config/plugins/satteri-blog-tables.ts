import type { HastPluginDefinition } from 'satteri';
import { isBlogPost } from './blog-scope';

/**
 * Sätteri hast plugin for blog-post body tables (scoped to `src/content/blog/`): wraps each
 * `<table>` in `<div class="table-scroll" data-label="Table N">`. A table wider than the screen
 * scrolls inside that box instead of widening the page, and it stays a real table: putting the
 * scroll on the `<table>` itself (`display: block`) costs it its table role in Safari.
 *
 * The post page's script turns a box into a focusable, labelled region only while its table overflows.
 */
export function satteriBlogTables(): HastPluginDefinition {
	return {
		name: 'blog-tables',
		element: {
			filter: ['table'],
			visit: (node, ctx) => {
				if (!isBlogPost(ctx)) return;
				const data = ctx.data as { blogTableCount?: number };
				data.blogTableCount = (data.blogTableCount ?? 0) + 1;
				ctx.wrapNode(node, { raw: `<div class="table-scroll" data-label="Table ${data.blogTableCount}"></div>` });
			},
		},
	};
}
