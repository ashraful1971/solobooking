interface PaginationProps {
	page: number;
	lastPage: number;
	onChange: ( page: number ) => void;
	bordered?: boolean;
}

// First, last and current ± 2, with '…' for any gap, so the control stays
// compact however many pages exist.
const pageRange = ( current: number, last: number ): Array< number | '…' > => {
	const pages = new Set< number >( [
		1,
		last,
		current - 2,
		current - 1,
		current,
		current + 1,
		current + 2,
	] );
	const sorted = [ ...pages ].filter( p => p >= 1 && p <= last ).sort( ( a, b ) => a - b );

	const withGaps: Array< number | '…' > = [];
	sorted.forEach( ( p, i ) => {
		if ( i > 0 && p - sorted[ i - 1 ] > 1 ) {
			withGaps.push( '…' );
		}
		withGaps.push( p );
	} );
	return withGaps;
};

const Pagination = ( { page, lastPage, onChange, bordered }: PaginationProps ) => {
	if ( lastPage <= 1 ) {
		return null;
	}

	return (
		<nav
			style={ {
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'flex-end',
				gap: 8,
				padding: '12px 20px',
				borderTop: bordered ? '1px solid var(--sb-border)' : undefined,
			} }
		>
			{ pageRange( page, lastPage ).map( ( p, i ) =>
				p === '…' ? (
					<span
						key={ `gap-${ i }` }
						style={ { width: 32, textAlign: 'center', color: 'var(--sb-muted)', fontSize: 13 } }
					>
						…
					</span>
				) : (
					<button
						key={ p }
						type="button"
						aria-current={ page === p ? 'page' : undefined }
						onClick={ () => onChange( p ) }
						style={ {
							width: 32,
							height: 32,
							borderRadius: 8,
							border: '1px solid var(--sb-border)',
							background: page === p ? 'var(--sb-accent)' : 'var(--sb-card)',
							color: page === p ? '#fff' : 'var(--sb-text)',
							fontWeight: 500,
							fontSize: 13,
							cursor: 'pointer',
							fontFamily: 'inherit',
						} }
					>
						{ p }
					</button>
				),
			) }
		</nav>
	);
};

export default Pagination;
