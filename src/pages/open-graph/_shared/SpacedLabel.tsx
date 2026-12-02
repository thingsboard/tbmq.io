// src/pages/open-graph/_shared/SpacedLabel.tsx
//
// Uppercase, letter-spaced label line (eyebrow, slab labels).

/** Width of a Roboto Bold space, in em. */
const SPACE_EM = 0.248;

interface SpacedLabelProps {
	text: string;
	fontSize: number;
	/** Letter spacing in em. */
	spacing: number;
	centered?: boolean;
	style?: Record<string, string | number>;
}

/**
 * Satori adds no letter spacing to the spaces between words, so a spaced label drawn as one string
 * has its words run together. Each word is its own box here and the gap between them is set by hand:
 * one space plus the letter spacing on each side of it (a word's box ends at its last letter).
 */
export function SpacedLabel({ text, fontSize, spacing, centered, style }: SpacedLabelProps) {
	const words = text.split(/\s+/).filter(Boolean);

	return (
		<div
			style={{
				display: 'flex',
				flexWrap: 'wrap',
				justifyContent: centered ? 'center' : 'flex-start',
				columnGap: Math.round(fontSize * (SPACE_EM + 2 * spacing)),
				fontSize,
				fontWeight: 700,
				letterSpacing: `${spacing}em`,
				textTransform: 'uppercase',
				...style,
			}}
		>
			{words.map((word) => (
				<div style={{ display: 'flex' }}>{word}</div>
			))}
		</div>
	);
}
