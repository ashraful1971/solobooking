import { cn } from '@/lib/utils';

export const TILE_CLASSES =
	'flex h-[54px] w-[51px] shrink-0 flex-col items-center justify-between overflow-hidden rounded-tile border border-line-tile bg-surface shadow-tile';

/**
 * Short weekday and day of month in the site locale, e.g. "WED" / "16".
 * @param date
 * @param locale
 */
export const dateTileParts = ( date: Date, locale?: string ) => ( {
	weekday: new Intl.DateTimeFormat( locale, { weekday: 'short' } )
		.format( date )
		.toLocaleUpperCase( locale ),
	day: new Intl.DateTimeFormat( locale, { day: 'numeric' } ).format( date ),
} );

interface DateTileProps {
	date: Date;
	locale?: string;
	className?: string;
}

// Reference: design-concepts/coast-v8/style.css (.paper).
const DateTile = ( { date, locale, className }: DateTileProps ) => {
	const { weekday, day } = dateTileParts( date, locale );
	return (
		<div aria-hidden="true" className={ cn( TILE_CLASSES, className ) }>
			<span className="block w-full bg-linear-to-b from-date-band-from to-date-band-to text-center text-[10.5px] leading-[18px] font-[670] tracking-[0.07em] text-white">
				{ weekday }
			</span>
			<strong className="pb-1 text-[22px] leading-[1.35] font-[630] tracking-[-0.05em]">
				{ day }
			</strong>
		</div>
	);
};

export default DateTile;
