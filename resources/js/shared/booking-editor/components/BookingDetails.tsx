import { __ } from '@wordpress/i18n';
import Avatar from '@/components/atoms/Avatar';
import Button from '@/components/atoms/Button';
import StatusBadge from '@/components/molecules/StatusBadge';
import { formatMoney } from '@/lib/money';
import type { Booking } from '@/types/api';
import {
	canDeleteBooking,
	canRecordCash,
	holdsTime,
	methodLabel,
	paymentLabel,
	priceLabel,
	remainingBalance,
} from '../lib/payment';
import TicketCard from './TicketCard';

export type DetailAction = 'edit' | 'cancel' | 'delete' | 'cash';

interface BookingDetailsProps {
	booking: Booking;
	onAction: ( action: DetailAction ) => void;
}

const Row = ( { term, children }: { term: string; children: string } ) => (
	<>
		<dt className="text-muted">{ term }</dt>
		<dd className="m-0 text-end font-[560]">{ children }</dd>
	</>
);

// Reference: design-concepts/coast-v8/booking-editor.js (showBooking, .booking-detail).
const BookingDetails = ( { booking, onAction }: BookingDetailsProps ) => {
	const payment = booking.payment;
	const open = holdsTime( booking );
	const cash = canRecordCash( booking );
	const remaining = remainingBalance( booking );
	const title = booking.booking_type?.name ?? __( 'Service no longer available', 'solo-booking' );

	return (
		<div className="text-[13.5px]">
			<div className="mt-[22px] mb-[18px] flex items-center gap-3">
				<Avatar
					name={ booking.name }
					seed={ ( booking.email ?? booking.name ).toLowerCase() }
					className="size-11 flex-none text-[15px]"
				/>
				<div className="min-w-0 [overflow-wrap:anywhere]">
					<h3 className="m-0 text-[17px] font-[610] tracking-[-0.03em]">{ booking.name }</h3>
					{ booking.email && (
						<small className="mt-[2px] block text-small text-muted">{ booking.email }</small>
					) }
					{ booking.phone && (
						<small className="mt-[2px] block text-small text-muted">{ booking.phone }</small>
					) }
				</div>
				<StatusBadge status={ booking.status } className="ms-auto flex-none" />
			</div>
			<TicketCard booking={ booking } title={ title } />
			<dl className="my-6 grid grid-cols-[1fr_auto] gap-[14px] max-[760px]:grid-cols-2">
				<Row term={ __( 'Service price', 'solo-booking' ) }>{ priceLabel( booking.amount ) }</Row>
				<Row term={ __( 'Payment', 'solo-booking' ) }>
					{ payment
						? `${ formatMoney( payment.amount ) } · ${ paymentLabel( booking ) }`
						: paymentLabel( booking ) }
				</Row>
				{ payment && (
					<Row term={ __( 'Method', 'solo-booking' ) }>{ methodLabel( payment.method ) }</Row>
				) }
				{ remaining > 0 && (
					<Row term={ __( 'Remaining balance', 'solo-booking' ) }>{ formatMoney( remaining ) }</Row>
				) }
			</dl>
			{ booking.description && (
				<div className="border-t border-line py-[15px] [overflow-wrap:anywhere]">
					<b className="font-[600]">{ __( 'Notes', 'solo-booking' ) }</b>
					<p className="mt-1 whitespace-pre-line text-muted">{ booking.description }</p>
				</div>
			) }
			{ ( open || canDeleteBooking( booking ) ) && (
				<div className="flex flex-wrap gap-x-[18px]">
					{ open && (
						<Button
							variant="plain"
							data-op="cancel"
							className="px-0! text-danger-fg"
							onClick={ () => onAction( 'cancel' ) }
						>
							{ __( 'Cancel booking', 'solo-booking' ) }
						</Button>
					) }
					{ canDeleteBooking( booking ) && (
						<Button
							variant="plain"
							data-op="delete"
							className="px-0! text-danger-fg"
							onClick={ () => onAction( 'delete' ) }
						>
							{ __( 'Delete', 'solo-booking' ) }
						</Button>
					) }
				</div>
			) }
			{ open && (
				<div className="mt-3 flex flex-wrap justify-end gap-[10px] border-t border-line pt-[18px]">
					<Button
						data-op="edit"
						icon="edit"
						variant={ cash ? 'secondary' : 'primary' }
						onClick={ () => onAction( 'edit' ) }
					>
						{ __( 'Edit booking', 'solo-booking' ) }
					</Button>
					{ cash && (
						<Button data-op="cash" variant="primary" onClick={ () => onAction( 'cash' ) }>
							{ __( 'Mark as paid', 'solo-booking' ) }
						</Button>
					) }
				</div>
			) }
		</div>
	);
};

export default BookingDetails;
