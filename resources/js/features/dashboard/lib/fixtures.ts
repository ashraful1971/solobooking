import type { DashboardBooking } from '../types';

export const booking = (
	id: number,
	start: string,
	end: string,
	overrides: Partial< DashboardBooking > = {},
): DashboardBooking => ( {
	id,
	booking_type_id: 1,
	name: `Client ${ id }`,
	email: null,
	phone: null,
	description: null,
	status: 'approved',
	amount: 0,
	paid_amount: 0,
	currency: 'USD',
	start_local: `${ start }:00`,
	end_local: `${ end }:00`,
	start_utc: `${ start }:00`,
	end_utc: `${ end }:00`,
	service: 'Consultation',
	duration: null,
	buffer_minutes: 0,
	payment: null,
	...overrides,
} );
