/*
 * Stand-in for the piece another V8 change owns. It keeps the name and shape the owning change
 * will provide, so replacing it is a one-line import change: useBookingEditor → C6 (booking editor).
 * See docs/redesign/CONTRACTS.md.
 */
import { useState } from 'react';
import BookingDrawer from '@/features/bookings/components/BookingDrawer';
import NewBookingDrawer from '@/features/bookings/components/NewBookingDrawer';
import type { Booking } from '@/types/api';
import type { DashboardBooking } from './types';

export interface BookingPrefill {
	name?: string;
	email?: string;
	phone?: string;
	booking_type_id?: number;
	date?: string;
	start_time?: string;
}

const toBooking = ( booking: DashboardBooking ): Booking => ( {
	id: booking.id,
	booking_type_id: booking.booking_type_id,
	booking_type: booking.service ?? undefined,
	name: booking.name,
	phone: booking.phone,
	email: booking.email,
	start_local: booking.start_local,
	end_local: booking.end_local,
	amount: booking.amount,
	paid_amount: booking.paid_amount,
	status: booking.status as Booking[ 'status' ],
	description: booking.description,
	payment: booking.payment as Booking[ 'payment' ],
} );

/**
 * View a booking or start a new one. The existing drawers sit underneath until C6's shared editor
 * replaces them; the stand-in accepts (and ignores) the prefill so call sites stay final.
 * @param fresh
 */
export const useBookingEditor = ( fresh: DashboardBooking[] = [] ) => {
	const [ viewing, setViewing ] = useState< DashboardBooking | null >( null );
	const [ creating, setCreating ] = useState( false );

	return {
		openBooking: ( booking: DashboardBooking ) => setViewing( booking ),
		openNew: ( prefill?: BookingPrefill ) => {
			void prefill;
			setCreating( true );
		},
		dialogs: (
			<>
				<BookingDrawer
					booking={
						viewing ? toBooking( fresh.find( b => b.id === viewing.id ) ?? viewing ) : null
					}
					onClose={ () => setViewing( null ) }
				/>
				{ creating && <NewBookingDrawer onClose={ () => setCreating( false ) } /> }
			</>
		),
	};
};
