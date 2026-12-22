import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import Icon, { type IconName } from '@/components/atoms/Icon';
import { formatDate, formatTime } from '@/lib/format';
import { useAllBookingTypes } from '@/hooks/useBookingTypes';
import { addDays } from '../lib/preview';

// Reference: design-concepts/coast-v8/settings.css (.client-view, .profile-top, .ticket-view).

export const initials = ( name: string ): string =>
	name
		.trim()
		.split( /\s+/ )
		.filter( Boolean )
		.slice( 0, 2 )
		.map( word => word.charAt( 0 ).toLocaleUpperCase() )
		.join( '' );

export const ProfileTop = ( { business, owner }: { business: string; owner: string } ) => (
	<div className="sb-settings-profile-top">
		<div className="sb-settings-marker" aria-hidden="true">
			{ initials( owner || business ) || '–' }
		</div>
		<div>
			<h3>{ business }</h3>
			<small>{ owner }</small>
		</div>
	</div>
);

export const Ticket = ( {
	icon,
	title,
	detail,
}: {
	icon: IconName;
	title: ReactNode;
	detail?: ReactNode;
} ) => (
	<div className="sb-settings-ticket">
		<Icon name={ icon } size={ 22 } />
		<span>
			<b>{ title }</b>
			{ detail && <small>{ detail }</small> }
		</span>
	</div>
);

/** Active services for previews: name, minutes, price in cents. */
export const usePreviewServices = () => {
	const query = useAllBookingTypes();
	return { ...query, services: ( query.data ?? [] ).filter( service => service.active !== false ) };
};

/**
 * Sample appointment for previews: tomorrow at 9:30 in the site locale.
 * @param today
 */
export const sampleWhen = ( today: string ): string =>
	`${ formatDate( addDays( today, 1 ), {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
	} ) } · ${ formatTime( '09:30' ) }`;

export const sampleClient = () => __( 'Jordan Ellis', 'solo-booking' );
