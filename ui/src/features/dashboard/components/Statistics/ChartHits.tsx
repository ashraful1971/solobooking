import { sprintf } from '@wordpress/i18n';
import Tooltip from '@/components/molecules/Tooltip';
import { formatMoney } from '@/lib/money';
import type { Bucket } from '../../lib/buckets';
import { dateSpan } from '../../lib/period';
import { bookingsLabel } from './StatisticsStrip';

interface ChartHitsProps {
	buckets: Bucket[];
	onOpen: () => void;
}

/**
 * Invisible columns over a mini chart: pointer hover shows that bucket's totals, click opens the breakdown.
 * @param root0
 * @param root0.buckets
 * @param root0.onOpen
 */
const ChartHits = ( { buckets, onOpen }: ChartHitsProps ) => (
	<div className="absolute inset-0 flex cursor-pointer" onClick={ onOpen } role="presentation">
		{ buckets.map( bucket => (
			<Tooltip
				key={ bucket.start }
				content={
					<>
						<b>{ dateSpan( bucket.start, bucket.end ) }</b>
						<br />
						{ sprintf(
							'%1$s · %2$s',
							bookingsLabel( bucket.bookings ),
							formatMoney( bucket.received ),
						) }
					</>
				}
			>
				<span className="h-full flex-1" />
			</Tooltip>
		) ) }
	</div>
);

export default ChartHits;
