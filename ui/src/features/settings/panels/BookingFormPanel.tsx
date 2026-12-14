import { __ } from '@wordpress/i18n';
import FormField from '@/components/molecules/FormField';
import SectionHeader from '@/components/molecules/SectionHeader';
import SaveRow from '@/components/molecules/SaveRow';

interface BookingFormPanelProps {
	settings: Record< string, string >;
	onChange: ( key: string, val: string ) => void;
	onSave: () => void;
	isLoading: boolean;
}

const BookingFormPanel = ( { settings, onChange, onSave, isLoading }: BookingFormPanelProps ) => {
	return (
		<div style={ { display: 'flex', flexDirection: 'column', gap: 22 } }>
			<SectionHeader
				title={ __( 'Booking Form', 'solo-booking' ) }
				sub={ __( 'What clients see after they book', 'solo-booking' ) }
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
			>
				<input
					className="sb-input"
					placeholder="https://yoursite.com/thank-you"
					value={ settings.redirect_url ?? '' }
					onChange={ e => onChange( 'redirect_url', e.target.value ) }
				/>
			</FormField>

			<SaveRow onSave={ onSave } isLoading={ isLoading } />
		</div>
	);
};

export default BookingFormPanel;
