import ArtBanner from '@/components/molecules/ArtBanner';
import { formatTimeRange } from '@/lib/format';
import { shortDay } from '@/lib/dates';
import type { Booking } from '@/types/api';

// Reference: design-concepts/coast-v8/bookings.css (.ticket).
const TicketCard = ( { booking, title }: { booking: Booking; title: string } ) => (
	<ArtBanner size="sm" className="min-h-0 px-[18px] py-[23px]">
		<h3 className="m-0 max-w-[72%] font-editorial text-[22px] leading-[1.28] font-[500] tracking-[-0.045em] [overflow-wrap:anywhere] max-[760px]:max-w-none">
			{ title }
		</h3>
		<p className="mt-1 text-small text-ink-soft">
			{ shortDay( booking.start_local.slice( 0, 10 ) ) }
			{ ' · ' }
			{ formatTimeRange(
				booking.start_local.slice( 11, 16 ),
				( booking.end_local ?? booking.start_local ).slice( 11, 16 ),
			) }
		</p>
	</ArtBanner>
);

export default TicketCard;
