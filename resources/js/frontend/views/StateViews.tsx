import { __, sprintf } from '@wordpress/i18n';
import Button from '../components/atoms/Button';
import MessageState from '../components/molecules/MessageState';

export function LoadingView() {
	return (
		<div className="skeleton" role="status">
			<span className="label">{ __( 'Loading services…', 'solo-booking' ) }</span>
			{ Array.from( { length: 4 }, ( _, i ) => (
				<div key={ i } />
			) ) }
		</div>
	);
}

export function LoadErrorView( { onRetry }: { onRetry: () => void } ) {
	return (
		<MessageState
			asHeading
			title={ __( 'Couldn’t load services', 'solo-booking' ) }
			text={ __( 'Check your connection and try again.', 'solo-booking' ) }
		>
			<Button variant="primary" onClick={ onRetry }>
				{ __( 'Try again', 'solo-booking' ) }
			</Button>
		</MessageState>
	);
}

export function NoServicesView( { email, name }: { email: string; name: string } ) {
	return (
		<MessageState
			asHeading
			title={ __( 'No services available', 'solo-booking' ) }
			text={ sprintf(
				/* translators: %s: business name or email */
				__( 'Contact %s to arrange a booking.', 'solo-booking' ),
				name || email,
			) }
		>
			{ email && <a href={ `mailto:${ email }` }>{ email }</a> }
		</MessageState>
	);
}
