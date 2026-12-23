import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

const COUNT = 19;

// Positions are fixed so the shimmer looks the same on every render.
const glints = Array.from( { length: COUNT }, ( _, i ) => {
	const depth = ( ( i * 7 ) % COUNT ) / COUNT;
	return {
		'--x': `${ 65.5 + Math.sin( i * 6.85 ) * ( 2 + depth * 4 ) }%`,
		'--y': `${ 62.5 + depth * 22 }%`,
		'--w': `${ 0.38 + ( ( i * 13 ) % 10 ) / 10 }%`,
		'--d': `${ ( ( i * 9 ) % COUNT ) * 0.092 }s`,
	} as CSSProperties;
} );

interface GlintsProps {
	shining: boolean;
	className?: string;
}

/**
 * Light glints over the water in the coast artwork; styled in design-system/motion.css.
 * @param root0
 * @param root0.shining
 * @param root0.className
 */
const Glints = ( { shining, className }: GlintsProps ) => (
	<div aria-hidden="true" className={ cn( 'sb-glints', shining && 'is-shining', className ) }>
		{ glints.map( ( vars, i ) => (
			// eslint-disable-next-line react/forbid-dom-props -- dynamic position
			<i key={ i } style={ vars } />
		) ) }
	</div>
);

export default Glints;
