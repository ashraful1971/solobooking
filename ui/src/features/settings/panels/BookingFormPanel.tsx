import { __ } from '@wordpress/i18n';
import { LinkRow, useBookingPageDialogs } from '@/shared/setup';
import FormField from '@/components/molecules/FormField';
import SectionHeading from '@/components/molecules/SectionHeading';
import SaveRow from '@/components/molecules/SaveRow';
import type { SettingsPanelProps } from '../types';

// Mirrors the server rule: only a full http(s) link on this site is followed.
function redirectUrlError( value: string ): string | undefined {
	if ( ! value.trim() ) {
		return undefined;
	}
	try {
		const url = new URL( value.trim() );
		if (
			[ 'http:', 'https:' ].includes( url.protocol ) &&
			url.hostname === window.location.hostname
		) {
			return undefined;
		}
	} catch {}
	return __( 'Enter a full link to a page on this site, starting with https://', 'solo-booking' );
}

const BookingFormPanel = ( { settings, onChange, onSave, isLoading }: SettingsPanelProps ) => {
	const dialogs = useBookingPageDialogs();
	const redirectError = redirectUrlError( settings.redirect_url ?? '' );

	return (
		<div style={ { display: 'flex', flexDirection: 'column', gap: 22 } }>
			<SectionHeading title={ __( 'Booking Form', 'solo-booking' ) } />
			<p className="text-body text-muted">
				{ __( 'What clients see after they book', 'solo-booking' ) }
			</p>

			<LinkRow
				icon="link"
				title={ __( 'Booking page', 'solo-booking' ) }
				description={ __(
					'See your page, copy its link or add the form to another page.',
					'solo-booking',
				) }
				onClick={ () => dialogs.open( 'manage' ) }
			/>

			<FormField
				label={ __( 'Success message', 'solo-booking' ) }
				hint={ __( "Shown after a booking that doesn't redirect.", 'solo-booking' ) }
			>
				<textarea
					className="sb-input"
					value={
						settings.success_message ??
						__( 'Thank you! Your booking is confirmed.', 'solo-booking' )
					}
					onChange={ e => onChange( 'success_message', e.target.value ) }
					style={ { height: 90 } }
				/>
			</FormField>

			<FormField
				label={ __( 'Redirect URL after booking', 'solo-booking' ) }
				hint={ __(
					'Send clients to this page after booking (must be on your site). Leave blank to show the message above.',
					'solo-booking',
				) }
				error={ redirectError }
			>
				<input
					className="sb-input"
					placeholder={ __( 'https://yoursite.com/thank-you', 'solo-booking' ) }
					value={ settings.redirect_url ?? '' }
					onChange={ e => onChange( 'redirect_url', e.target.value ) }
				/>
			</FormField>

			<SaveRow onSave={ onSave } isLoading={ isLoading } disabled={ Boolean( redirectError ) } />
		</div>
	);
};

export default BookingFormPanel;
