import { __, sprintf } from '@wordpress/i18n';
import { cn } from '@/lib/utils';
import IconButton from '@/components/atoms/IconButton';

/**
 * "11–20 of 42" when the totals are known.
 * @param page
 * @param perPage
 * @param total
 */
export const rangeText = ( page: number, perPage: number, total: number ): string => {
	const start = ( page - 1 ) * perPage + 1;
	const end = Math.min( page * perPage, total );
	/* translators: 1: first item number, 2: last item number, 3: total items. */
	return sprintf( __( '%1$d–%2$d of %3$d', 'solo-booking' ), start, end, total );
};

interface PaginationProps {
	page: number;
	lastPage: number;
	onChange: ( page: number ) => void;
	total?: number;
	perPage?: number;
	bordered?: boolean;
	/** Replaces the "11–20 of 42" text (e.g. "1–6 of 10 bookings"); the bar then shows even on one page. */
	summary?: string;
	className?: string;
}

// Reference: design-concepts/coast-v8 (#paging, #page-count, #page-no).
const Pagination = ( {
	page,
	lastPage,
	onChange,
	total,
	perPage,
	bordered,
	summary,
	className,
}: PaginationProps ) => {
	if ( lastPage <= 1 && summary === undefined ) {
		return null;
	}

	/* translators: 1: current page, 2: number of pages. */
	const position = sprintf( __( '%1$d / %2$d', 'solo-booking' ), page, lastPage );

	return (
		<nav
			aria-label={ __( 'Pagination', 'solo-booking' ) }
			className={ cn(
				'flex min-h-[55px] items-center justify-between gap-3 px-[var(--sb-inset)] text-small text-quiet tabular-nums',
				bordered && 'border-t border-line',
				className,
			) }
		>
			<span role="status">
				{ summary ?? ( total !== undefined && perPage ? rangeText( page, perPage, total ) : '' ) }
			</span>
			<div className={ cn( 'flex items-center gap-[10px]', lastPage <= 1 && 'hidden' ) }>
				<IconButton
					icon="chevronLeft"
					size="xs"
					label={ __( 'Previous page', 'solo-booking' ) }
					disabled={ page <= 1 }
					onClick={ () => onChange( page - 1 ) }
				/>
				<span aria-current="page">{ position }</span>
				<IconButton
					icon="chevronRight"
					size="xs"
					label={ __( 'Next page', 'solo-booking' ) }
					disabled={ page >= lastPage }
					onClick={ () => onChange( page + 1 ) }
				/>
			</div>
		</nav>
	);
};

export default Pagination;
