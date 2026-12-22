import { __, sprintf } from '@wordpress/i18n';
import Avatar from '@/components/atoms/Avatar';
import Icon from '@/components/atoms/Icon';
import StatusBadge, { statusLabel } from '@/components/molecules/StatusBadge';
import { formatTime } from '@/lib/format';
import { priceLabel, sessionMinutes } from '@/shared/booking-editor';
import type { Booking } from '@/types/api';

interface AgendaRowProps {
	booking: Booking;
	highlighted: boolean;
	onOpen: ( booking: Booking ) => void;
	onHighlight: ( id: number | null ) => void;
}

const minutesText = ( minutes: number ) =>
	sprintf(
		/* translators: %d: duration in minutes */
		__( '%d min', 'solo-booking' ),
		minutes,
	);

// Reference: design-concepts/coast-v8/bookings.js (listRow) and bookings.css (.visit-row).
const AgendaRow = ( { booking, highlighted, onOpen, onHighlight }: AgendaRowProps ) => {
	const time = formatTime( booking.start_local.slice( 11, 16 ) );
	const minutes = minutesText( sessionMinutes( booking ) );
	const service = booking.booking_type?.name ?? __( 'Service removed', 'solo-booking' );
	const price = priceLabel( booking.amount );
	return (
		<button
			type="button"
			data-booking={ booking.id }
			data-highlight={ highlighted }
			className="sb-bk-row"
			aria-label={ [
				time,
				minutes,
				booking.name,
				service,
				statusLabel( booking.status ),
				price,
			].join( ', ' ) }
			onClick={ () => onOpen( booking ) }
			onPointerEnter={ () => onHighlight( booking.id ) }
			onPointerLeave={ () => onHighlight( null ) }
			onFocus={ () => onHighlight( booking.id ) }
			onBlur={ () => onHighlight( null ) }
		>
			<span className="sb-bk-time">
				{ time }
				<small>{ minutes }</small>
			</span>
			<span aria-hidden="true" className="contents">
				<Avatar
					name={ booking.name }
					seed={ ( booking.email ?? booking.name ).toLowerCase() }
					className="sb-bk-avatar size-[38px] max-[1250px]:size-9 min-[1001px]:max-[1110px]:size-[33px] max-[760px]:size-8 max-[395px]:hidden"
				/>
			</span>
			<span className="sb-bk-label min-w-0">
				<b>{ booking.name }</b>
				<small>{ service }</small>
			</span>
			<StatusBadge
				status={ booking.status }
				className="sb-bk-badge justify-self-start max-[760px]:gap-1 max-[760px]:px-[5px] max-[760px]:py-1 max-[760px]:text-[10.5px]"
			/>
			<span className="sb-bk-cost">{ price }</span>
			<Icon name="chevronRight" size={ 16 } className="sb-bk-chevron" />
		</button>
	);
};

export default AgendaRow;
