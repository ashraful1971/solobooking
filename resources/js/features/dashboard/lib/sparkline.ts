export interface Sparkline {
	line: string;
	area: string;
	points: Array< [ number, number ] >;
}

const WIDTH = 90;
const BOTTOM = 32;
const RANGE = 29;

/**
 * Smooth line through the values, drawn in V8's 98 x 38 chart box.
 * @param values
 */
export const sparkline = ( values: number[] ): Sparkline => {
	const peak = Math.max( ...values, 1 );
	const step = WIDTH / Math.max( 1, values.length - 1 );
	const points = values.map( ( value, index ): [ number, number ] => [
		index * step,
		BOTTOM - ( value * RANGE ) / peak,
	] );
	const line = points
		.map( ( [ x, y ], index ) =>
			index
				? `C${ x - step / 2 } ${ points[ index - 1 ][ 1 ] } ${ x - step / 2 } ${ y } ${ x } ${ y }`
				: `M${ x } ${ y }`,
		)
		.join( ' ' );
	return { line, area: `${ line }V36H0Z`, points };
};
