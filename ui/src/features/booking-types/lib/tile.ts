export const TILE_COLORS = [
	'peach',
	'lilac',
	'aqua',
	'honey',
	'blue',
	'rose',
	'mint',
	'orchid',
] as const;

export type TileColorName = ( typeof TILE_COLORS )[ number ];

// Full class strings so Tailwind sees them; the pairs are the --sb-palette-* tokens.
export const TILE_CLASSES: Record< TileColorName, string > = {
	peach: 'bg-[var(--sb-palette-peach-bg)] text-[var(--sb-palette-peach-fg)]',
	lilac: 'bg-[var(--sb-palette-lilac-bg)] text-[var(--sb-palette-lilac-fg)]',
	aqua: 'bg-[var(--sb-palette-aqua-bg)] text-[var(--sb-palette-aqua-fg)]',
	honey: 'bg-[var(--sb-palette-honey-bg)] text-[var(--sb-palette-honey-fg)]',
	blue: 'bg-[var(--sb-palette-blue-bg)] text-[var(--sb-palette-blue-fg)]',
	rose: 'bg-[var(--sb-palette-rose-bg)] text-[var(--sb-palette-rose-fg)]',
	mint: 'bg-[var(--sb-palette-mint-bg)] text-[var(--sb-palette-mint-fg)]',
	orchid: 'bg-[var(--sb-palette-orchid-bg)] text-[var(--sb-palette-orchid-fg)]',
};

const isTileColor = ( value: unknown ): value is TileColorName =>
	TILE_COLORS.includes( value as TileColorName );

/**
 * The stored colour, or the one the server would have started from when none is stored yet.
 * @param service
 * @param service.id
 * @param service.tile_color
 */
export const tileColorOf = ( service: {
	id: number;
	tile_color?: string | null;
} ): TileColorName =>
	isTileColor( service.tile_color )
		? service.tile_color
		: TILE_COLORS[ ( Math.max( 1, service.id ) - 1 ) % TILE_COLORS.length ];

type Segmenter = {
	segment: ( text: string ) => Iterable< { segment: string } >;
};

const segmenter = (): Segmenter | null => {
	const Ctor = (
		Intl as unknown as {
			Segmenter?: new ( locale?: string, options?: { granularity: string } ) => Segmenter;
		}
	 ).Segmenter;
	return typeof Ctor === 'function' ? new Ctor( undefined, { granularity: 'grapheme' } ) : null;
};

/**
 * First grapheme of the name, upper-cased unless that would split it ("ß" stays "ß").
 * @param name
 */
export const tileInitial = ( name: string ): string => {
	const text = name.trim();
	const seg = segmenter();
	const letter = seg
		? ( seg.segment( text )[ Symbol.iterator ]().next().value?.segment as string | undefined )
		: Array.from( text )[ 0 ];
	const first = letter || '?';
	const capital = first.toLocaleUpperCase();
	return Array.from( capital ).length > Array.from( first ).length ? first : capital;
};
