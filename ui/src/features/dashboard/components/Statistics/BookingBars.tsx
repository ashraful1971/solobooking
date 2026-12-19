import { cn } from '@/lib/utils';
import { barHeights, type Bucket } from '../../lib/buckets';
import ChartHits from './ChartHits';

interface ChartProps {
	buckets: Bucket[];
	single: boolean;
	onOpen: () => void;
}

// Reference: design-concepts/coast-v8/style.css (#book-bars).
const BookingBars = ( { buckets, single, onOpen }: ChartProps ) => {
	const heights = barHeights( buckets );
	return (
		<div
			aria-hidden="true"
			className={ cn( 'relative flex h-full items-end gap-[5px]', single && 'hidden' ) }
		>
			{ heights.map( ( height, index ) => (
				<i
					key={ buckets[ index ].start }
					// eslint-disable-next-line react/forbid-dom-props -- dynamic bar height
					style={ { height: `${ height }%` } }
					className={ cn(
						'w-2 origin-bottom animate-[sb-grow-bar_0.28s_ease-out] rounded-[3px] bg-bar',
						index === heights.length - 1 && 'bg-bar-strong',
					) }
				/>
			) ) }
			<ChartHits buckets={ buckets } onOpen={ onOpen } />
		</div>
	);
};

export default BookingBars;
