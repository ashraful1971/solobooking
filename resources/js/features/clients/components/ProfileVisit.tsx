import { __, sprintf } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';
import StatusBadge from '@/components/molecules/StatusBadge';
import { formatMoney } from '@/lib/money';
import { holdsTime, priceLabel } from '@/shared/booking-editor';
import type { ClientProfileBooking } from '@/types/api';
import { visitWhen } from '../lib/bookingDate';

interface ProfileVisitProps {
	booking: ClientProfileBooking;
	today: string;
	/** History dialog row: status, price and what was paid. */
	full?: boolean;
	onOpen: ( booking: ClientProfileBooking ) => void;
}

// Reference: design-concepts/coast-v8/clients.js (visitButton).
const ProfileVisit = ( { booking, today, full, onOpen }: ProfileVisitProps ) => {
	const active = holdsTime( booking ) && booking.upcoming;
	const tag = () => {
		if ( full ) {
			return (
				<>
					<StatusBadge
						status={ booking.status }
						className="justify-self-start max-[630px]:px-[5px] max-[630px]:text-[10.5px]"
					/>
					<span className="sb-cl-cost">
						{ priceLabel( booking.amount, booking.currency ) }
						{ booking.amount > 0 && (
							<small>
								{ sprintf(
									/* translators: %s: amount received, e.g. "$30" */
									__( '%s paid', 'solo-booking' ),
									formatMoney( booking.paid_amount, booking.currency ),
								) }
							</small>
						) }
					</span>
				</>
			);
		}
		return active || ! holdsTime( booking ) ? (
			<StatusBadge status={ booking.status } className="text-[11px]" />
		) : (
			<span className="sb-cl-past-price">{ priceLabel( booking.amount, booking.currency ) }</span>
		);
	};
	return (
		<button
			type="button"
			className="sb-cl-visit"
			data-visit={ booking.id }
			data-scheduled={ active ? booking.status : undefined }
			onClick={ () => onOpen( booking ) }
		>
			<span className="sb-cl-visit-label">
				<b>{ booking.service_name }</b>
				<small>{ visitWhen( booking.start_local, today ) }</small>
			</span>
			{ tag() }
			<Icon name="chevronRight" size={ 15 } className="sb-cl-visit-chevron" />
		</button>
	);
};

export default ProfileVisit;
