// The campaign the site-wide announcement bar (`PromoBanner.astro`) runs, and what the menu marks while it runs.
// Ending a campaign is one edit here: set `PROMO_SLIDE` to `undefined`, and the bar, its reserved band and the
// menu's `New` tag go with it.
//
// Relative specifiers ending in `.ts` only: `navigation.ts` reads this under `node --test`.
import type { MenuBadgeKey } from './product-badges.ts';

export interface PromoSlide {
	href: string;
	/** The product the slide announces. `tbmq-lite` tags TBMQ Lite `New` in the menu, wherever `href` points. */
	announces?: MenuBadgeKey;
	/** Paths the bar is hidden under: the page it points at and its docs. */
	hideUnder: string[];
	/** HTML. No-break spaces (U+00A0) keep names on one line where a phone wraps the message. */
	lead: string;
	/** The last words, held to the chevron so a wrapped message never leaves it alone. */
	tail: string;
}

export const PROMO_SLIDE: PromoSlide | undefined = {
	href: '/product/lite/',
	announces: 'tbmq-lite',
	hideUnder: ['/product/lite/', '/docs/lite/'],
	lead: '<strong>TBMQ Lite</strong> (beta): a self-contained MQTT broker with ',
	tail: 'zero external dependencies',
};

/**
 * TBMQ Lite's tag in the menu: `New` while the bar announces it, `Beta` after, until the first release. A function of
 * the slide, not an expression on `PROMO_SLIDE`: set to `undefined`, the constant narrows to `undefined` in this module,
 * and `PROMO_SLIDE?.announces` would fail the type check on the very edit that ends the campaign.
 */
export function liteMenuTag(slide: PromoSlide | undefined): 'New' | 'Beta' {
	return slide?.announces === 'tbmq-lite' ? 'New' : 'Beta';
}

export const LITE_MENU_TAG = liteMenuTag(PROMO_SLIDE);
