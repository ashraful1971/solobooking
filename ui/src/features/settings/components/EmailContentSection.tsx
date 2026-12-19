import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import FormField from '@/components/molecules/FormField';
import SectionHeading from '@/components/molecules/SectionHeading';
import type { EmailDefaults } from '@/types/api';
import type { SettingsPanelProps } from '../types';

type Kind = keyof EmailDefaults;

interface EmailContentSectionProps extends Pick< SettingsPanelProps, 'settings' | 'onChange' > {
	defaults: EmailDefaults;
}

const PLACEHOLDERS = [ '{customer_name}', '{service}', '{business_name}', '{date_time}' ];

const EmailContentSection = ( { settings, onChange, defaults }: EmailContentSectionProps ) => {
	const [ kind, setKind ] = useState< Kind >( 'confirmation' );

	const labels: Record< Kind, string > = {
		confirmation: __( 'Booking confirmation', 'solo-booking' ),
		reminder: __( 'Reminder', 'solo-booking' ),
		reschedule: __( 'Rescheduled booking', 'solo-booking' ),
		cancellation: __( 'Cancellation', 'solo-booking' ),
	};
	const subjectKey = `email_${ kind }_subject`;
	const messageKey = `email_${ kind }_message`;
	const subject = settings[ subjectKey ] ?? '';
	const message = settings[ messageKey ] ?? '';

	return (
		<>
			<SectionHeading title={ __( 'Email content', 'solo-booking' ) } className="mt-2 border-t" />
			<p className="text-body text-muted">
				{ __( 'Customize the emails your clients receive', 'solo-booking' ) }
			</p>

			<FormField label={ __( 'Email type', 'solo-booking' ) }>
				<select
					className="sb-input"
					value={ kind }
					onChange={ e => setKind( e.target.value as Kind ) }
				>
					{ ( Object.keys( labels ) as Kind[] ).map( key => (
						<option key={ key } value={ key }>
							{ labels[ key ] }
						</option>
					) ) }
				</select>
			</FormField>

			<FormField label={ __( 'Subject', 'solo-booking' ) }>
				<input
					className="sb-input"
					type="text"
					maxLength={ 200 }
					value={ subject }
					onChange={ e => onChange( subjectKey, e.target.value ) }
					placeholder={ defaults[ kind ].subject }
				/>
			</FormField>

			<FormField
				label={ __( 'Message', 'solo-booking' ) }
				hint={ sprintf(
					/* translators: %s: list of placeholders such as {customer_name} */
					__(
						'Shown above the booking details. Leave blank to use the default. You can use: %s',
						'solo-booking',
					),
					PLACEHOLDERS.join( ', ' ),
				) }
			>
				<textarea
					className="sb-input"
					maxLength={ 2000 }
					value={ message }
					onChange={ e => onChange( messageKey, e.target.value ) }
					placeholder={ defaults[ kind ].message }
					style={ { height: 130 } }
				/>
			</FormField>

			<div>
				<button
					type="button"
					className="sb-btn sb-btn-ghost"
					disabled={ subject === '' && message === '' }
					onClick={ () => {
						onChange( subjectKey, '' );
						onChange( messageKey, '' );
					} }
				>
					{ __( 'Reset to default', 'solo-booking' ) }
				</button>
			</div>
		</>
	);
};

export default EmailContentSection;
