import type { CSSProperties } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import Tooltip from '@/components/molecules/Tooltip';
import { formatMoney } from '@/lib/money';
import { barHeights, bucketLabel, type Bucket } from '../lib/chart';
import type { DateBucket } from '../lib/filters';

interface ActivityChartProps {
	buckets: Bucket[];
	selected: DateBucket | null;
	onSelect: ( bucket: DateBucket ) => void;
}

// Reference: design-concepts/coast-v8/payments.js (drawActivity) and payments.css (#receipt-chart).
const ActivityChart = ( { buckets, selected, onSelect }: ActivityChartProps ) => {
	const heights = barHeights( buckets );
	return (
		<div
			role="group"
			aria-label={ __( 'Filter by payment date', 'solo-booking' ) }
			className="sb-pay-chart"
		>
			{ buckets.map( ( bucket, index ) => {
				const label = bucketLabel( bucket );
				const amount = formatMoney( bucket.amount );
				return (
					<Tooltip key={ bucket.start } content={ `${ label } · ${ amount }` }>
						<button
							type="button"
							className="sb-pay-bar"
							data-bucket={ bucket.start }
							data-zero={ bucket.amount === 0 }
							aria-pressed={ selected?.start === bucket.start && selected?.end === bucket.end }
							aria-label={ sprintf(
								/* translators: 1: date or date range, 2: amount */
								__( '%1$s, %2$s received', 'solo-booking' ),
								label,
								amount,
							) }
							onClick={ () => onSelect( { start: bucket.start, end: bucket.end } ) }
						>
							<i
								// eslint-disable-next-line react/forbid-dom-props -- dynamic bar height and stagger
								style={
									{
										'--height': `${ heights[ index ] }%`,
										'--delay': `${ index * 18 }ms`,
									} as CSSProperties
								}
							/>
						</button>
					</Tooltip>
				);
			} ) }
		</div>
	);
};

export default ActivityChart;
