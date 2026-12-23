/*
 * The dashboard's entry into C6's shared booking editor (docs/redesign/CONTRACTS.md).
 */
import { useRef, useState } from '@wordpress/element';
import { BookingDialog, NewBookingDialog, type BookingPrefill } from '@/shared/booking-editor';
import type { Booking } from '@/types/api';
import type { DashboardBooking } from './types';

export type { BookingPrefill };

// Shown while the dialog loads the booking's fresh copy.
const toBooking = ( booking: DashboardBooking ): Booking => ( {
	id: booking.id,
	booking_type_id: booking.booking_type_id,
	booking_type: booking.service
		? {
				id: booking.booking_type_id,
				name: booking.service,
				duration: booking.duration ?? 0,
				price: booking.amount,
		  }
		: null,
	name: booking.name,
	phone: booking.phone,
	email: booking.email,
	start_local: booking.start_local,
	end_local: booking.end_local,
	start_utc: booking.start_utc,
	end_utc: booking.end_utc,
	amount: booking.amount,
	paid_amount: booking.paid_amount,
	status: booking.status as Booking[ 'status' ],
	description: booking.description,
	payment: booking.payment as Booking[ 'payment' ],
} );

/**
 * View a booking or start a new one (optionally prefilled with a day and time).
 * @param fresh Bookings already on screen, used as the dialog's first paint.
 */
export const useBookingEditor = ( fresh: DashboardBooking[] = [] ) => {
	const [ viewing, setViewing ] = useState< DashboardBooking | null >( null );
	const [ creating, setCreating ] = useState< BookingPrefill | null >( null );
	const shown = viewing ? fresh.find( b => b.id === viewing.id ) ?? viewing : null;
	const opener = useRef< HTMLElement | null >( null );
	const remember = () => {
		// eslint-disable-next-line @wordpress/no-global-active-element -- the opener must be read before the dialog takes focus
		opener.current = document.activeElement as HTMLElement | null;
	};
	const restore = ( event: Event ) => {
		if ( opener.current?.isConnected ) {
			event.preventDefault();
			opener.current.focus();
		}
	};

	return {
		openBooking: ( booking: DashboardBooking ) => {
			remember();
			setViewing( booking );
		},
		openNew: ( prefill?: BookingPrefill ) => {
			remember();
			setCreating( prefill ?? {} );
		},
		dialogs: (
			<>
				<BookingDialog
					bookingId={ shown?.id ?? null }
					booking={ shown ? toBooking( shown ) : undefined }
					onClose={ () => setViewing( null ) }
					onCloseAutoFocus={ restore }
				/>
				<NewBookingDialog
					open={ creating !== null }
					prefill={ creating ?? undefined }
					onClose={ () => setCreating( null ) }
					onCloseAutoFocus={ restore }
				/>
			</>
		),
	};
};
