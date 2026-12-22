import { __ } from '@wordpress/i18n';
import Dashboard from '@/features/dashboard';
import Bookings from '@/features/bookings';
import Clients from '@/features/clients';
import BookingTypes from '@/features/booking-types';
import Payments from '@/features/payments';
import Settings from '@/features/settings';
import type { ComponentType } from 'react';

interface AppRoute {
	label: string;
	path: string;
	/** Router pattern when the screen has sub-paths; `path` stays the menu link. */
	match?: string;
	component: ComponentType;
}

export const routes: AppRoute[] = [
	{ label: __( 'Dashboard', 'solo-booking' ), path: '/dashboard', component: Dashboard },
	{ label: __( 'Bookings', 'solo-booking' ), path: '/bookings', component: Bookings },
	{ label: __( 'Clients', 'solo-booking' ), path: '/clients', component: Clients },
	{ label: __( 'Services', 'solo-booking' ), path: '/booking_types', component: BookingTypes },
	{ label: __( 'Payments', 'solo-booking' ), path: '/payments', component: Payments },
	{
		label: __( 'Settings', 'solo-booking' ),
		path: '/settings',
		match: '/settings/:section?/:part?',
		component: Settings,
	},
];

export { legacyRedirects } from './paths';
