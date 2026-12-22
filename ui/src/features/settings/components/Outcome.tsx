import { __ } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';
import type { RedirectMode } from '../lib/draft';

export const defaultSuccessMessage = () =>
	__( 'Thank you! Your booking is confirmed.', 'solo-booking' );

/**
 * What a client sees after booking. Reference: settings.js (outcome).
 * @param root0
 * @param root0.mode
 * @param root0.redirectUrl
 * @param root0.message
 */
const Outcome = ( {
	mode,
	redirectUrl,
	message,
}: {
	mode: RedirectMode;
	redirectUrl: string;
	message: string;
} ) => {
	const redirect = mode === 'redirect';
	return (
		<div className="sb-settings-outcome">
			<Icon name={ redirect ? 'link' : 'checkCircle' } size={ 22 } />
			<span>
				<b>
					{ redirect
						? __( 'Redirect after booking', 'solo-booking' )
						: __( 'Booking complete', 'solo-booking' ) }
				</b>
				<small>
					{ redirect
						? redirectUrl || __( 'Enter a destination above', 'solo-booking' )
						: message.trim() || defaultSuccessMessage() }
				</small>
			</span>
		</div>
	);
};

export default Outcome;
