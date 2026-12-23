import type { ServiceOption } from '../../types';

const TILE_COLORS = [ 'peach', 'lilac', 'aqua', 'honey', 'blue', 'rose', 'mint', 'orchid' ];

function hash( value: string ): number {
	let sum = 0;
	for ( const char of value ) {
		sum = ( sum + char.charCodeAt( 0 ) ) % 4;
	}
	return sum;
}

/**
 * Shape by stable id (V8); tone from the stored tile colour when there is one.
 * @param service
 */
export function markIndexes( service: Pick< ServiceOption, 'id' | 'tile_color' > ) {
	const numeric = Number( service.id );
	const shape =
		Number.isInteger( numeric ) && numeric > 0 ? ( numeric - 1 ) % 4 : hash( String( service.id ) );
	const color = service.tile_color ? TILE_COLORS.indexOf( service.tile_color ) : -1;
	return { shape, tone: color >= 0 ? color % 4 : shape };
}

const repeat = < T, >( n: number, fn: ( i: number ) => T ) =>
	Array.from( { length: n }, ( _, i ) => fn( i ) );

function Geometric( { type }: { type: number } ) {
	if ( type === 0 ) {
		return (
			<>
				{ repeat( 6, i => (
					<ellipse
						key={ i }
						cx="20"
						cy="20"
						rx="6.2"
						ry="16"
						transform={ `rotate(${ i * 30 } 20 20)` }
					/>
				) ) }
			</>
		);
	}
	if ( type === 1 ) {
		return (
			<>
				{ repeat( 5, i => (
					<ellipse
						key={ i }
						cx={ 15 + i * 2.5 }
						cy="20"
						rx="10"
						ry="14"
						transform="rotate(36 20 20)"
					/>
				) ) }
			</>
		);
	}
	if ( type === 2 ) {
		return (
			<>
				{ repeat( 4, i => (
					<rect
						key={ i }
						x="8"
						y="8"
						width="24"
						height="24"
						rx="5"
						transform={ `rotate(${ 45 + i * 12 } 20 20)` }
					/>
				) ) }
			</>
		);
	}
	return (
		<>
			{ repeat( 4, i => (
				<path
					key={ i }
					d="M20 3Q20 20 37 20Q20 20 20 37Q20 20 3 20Q20 20 20 3Z"
					transform={ `rotate(${ i * 15 } 20 20)` }
				/>
			) ) }
		</>
	);
}

function Botanical( { type }: { type: number } ) {
	const count = [ 9, 6, 12, 5 ][ type ];
	return (
		<g transform={ `rotate(${ type * 17 + 8 } 20 20)` }>
			{ repeat( count, i => (
				<ellipse
					key={ i }
					cx="20"
					cy="11"
					rx={ [ 3.3, 5.6, 2.2, 6.6 ][ type ] }
					ry={ type === 3 ? 8 : 9 }
					transform={ `rotate(${ ( 360 * i ) / count } 20 20)` }
				/>
			) ) }
			<circle cx="20" cy="20" r="4" fill="#fff8ec" />
		</g>
	);
}

export default function ServiceMark( {
	service,
	style,
}: {
	service: Pick< ServiceOption, 'id' | 'tile_color' >;
	style: 'geometric' | 'botanical';
} ) {
	const { shape, tone } = markIndexes( service );
	return (
		<span className={ `motif tone${ tone }` } aria-hidden="true">
			<svg viewBox="0 0 40 40" focusable="false">
				{ style === 'botanical' ? <Botanical type={ shape } /> : <Geometric type={ shape } /> }
			</svg>
		</span>
	);
}
