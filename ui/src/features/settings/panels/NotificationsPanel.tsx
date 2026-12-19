import { __, _n, sprintf } from '@wordpress/i18n';
import FormField from '@/components/molecules/FormField';
import SectionHeading from '@/components/molecules/SectionHeading';
import SaveRow from '@/components/molecules/SaveRow';
import type { SettingsPanelProps } from '../types';
import Switch from '@/components/atoms/Switch';
import EmailContentSection from '../components/EmailContentSection';
import type { EmailDefaults } from '@/types/api';

const REMINDER_HOURS = [ 0, 1, 2, 12, 24, 48 ];
const CUTOFF_HOURS = [ 0, 1, 2, 12, 24, 48, 72 ];

// Keep a saved value selectable even if it isn't one of the presets.
const withCurrent = ( presets: number[], current: number ): number[] =>
	presets.includes( current ) ? presets : [ ...presets, current ].sort( ( a, b ) => a - b );

const hoursLabel = ( hours: number ): string =>
	sprintf(
		/* translators: %d: number of hours */
		_n( '%d hour', '%d hours', hours, 'solo-booking' ),
		hours,
	);

const intOption = ( value: string | undefined, fallback: number ): number => {
	const parsed = parseInt( value ?? '', 10 );
	return Number.isFinite( parsed ) && parsed >= 0 ? parsed : fallback;
};

interface NotificationsPanelProps extends SettingsPanelProps {
	emailDefaults?: EmailDefaults;
}

const NotificationsPanel = ( {
	settings,
	onChange,
	onSave,
	isLoading,
	emailDefaults,
}: NotificationsPanelProps ) => {
	const emailClient = settings.notif_new_booking !== 'false';
	const replyTo = settings.reply_to_email ?? '';
	const reminderHours = intOption( settings.reminder_hours, 24 );
	const allowCancel = settings.allow_customer_cancel !== '0';
	const cutoffHours = intOption( settings.cancel_cutoff_hours, 24 );

	return (
		<div style={ { display: 'flex', flexDirection: 'column', gap: 22 } }>
			<SectionHeading title={ __( 'Notifications', 'solo-booking' ) } />
			<p className="text-body text-muted">
				{ __( 'Emails sent when a booking is made', 'solo-booking' ) }
			</p>

			<div
				style={ {
					display: 'flex',
					justifyContent: 'space-between',
					alignItems: 'center',
					padding: '14px 16px',
					background: 'var(--sb-bg)',
					borderRadius: 12,
				} }
			>
				<div>
					<div style={ { fontWeight: 600, fontSize: 13.5, marginBottom: 2 } }>
						{ __( 'Email the client on booking', 'solo-booking' ) }
					</div>
					<div style={ { fontSize: 12.5, color: 'var(--sb-muted)' } }>
						{ __(
							'Send a confirmation email when a client books (you are always notified)',
							'solo-booking',
						) }
					</div>
				</div>
				<Switch
					labelHidden
					label={ __( 'Email the client on booking', 'solo-booking' ) }
					checked={ emailClient }
					onCheckedChange={ v => onChange( 'notif_new_booking', String( v ) ) }
				/>
			</div>

			<FormField
				label={ __( 'Reply-to email', 'solo-booking' ) }
				hint={ __( 'Where client replies go (defaults to your admin email).', 'solo-booking' ) }
			>
				<input
					className="sb-input"
					type="email"
					value={ replyTo }
					onChange={ e => onChange( 'reply_to_email', e.target.value ) }
					placeholder={ __( 'you@example.com', 'solo-booking' ) }
				/>
			</FormField>

			<SectionHeading title={ __( 'Reminders', 'solo-booking' ) } className="mt-2 border-t" />
			<p className="text-body text-muted">
				{ __( 'Help clients remember their appointment', 'solo-booking' ) }
			</p>
			<FormField
				label={ __( 'Send a reminder email', 'solo-booking' ) }
				hint={ __( 'Clients get one reminder before their appointment.', 'solo-booking' ) }
			>
				<select
					className="sb-input"
					value={ reminderHours }
					onChange={ e => onChange( 'reminder_hours', e.target.value ) }
				>
					{ withCurrent( REMINDER_HOURS, reminderHours ).map( hours => (
						<option key={ hours } value={ hours }>
							{ hours === 0
								? __( 'Off', 'solo-booking' )
								: sprintf(
										/* translators: %s: e.g. "24 hours" */
										__( '%s before', 'solo-booking' ),
										hoursLabel( hours ),
								  ) }
						</option>
					) ) }
				</select>
			</FormField>

			<SectionHeading title={ __( 'Cancellations', 'solo-booking' ) } className="mt-2 border-t" />
			<p className="text-body text-muted">
				{ __( 'Let clients cancel themselves from their confirmation email', 'solo-booking' ) }
			</p>
			<div
				style={ {
					display: 'flex',
					justifyContent: 'space-between',
					alignItems: 'center',
					padding: '14px 16px',
					background: 'var(--sb-bg)',
					borderRadius: 12,
				} }
			>
				<div>
					<div style={ { fontWeight: 600, fontSize: 13.5, marginBottom: 2 } }>
						{ __( 'Allow clients to cancel', 'solo-booking' ) }
					</div>
					<div style={ { fontSize: 12.5, color: 'var(--sb-muted)' } }>
						{ __( 'You are emailed whenever a client cancels.', 'solo-booking' ) }
					</div>
				</div>
				<Switch
					labelHidden
					label={ __( 'Allow clients to cancel', 'solo-booking' ) }
					checked={ allowCancel }
					onCheckedChange={ v => onChange( 'allow_customer_cancel', v ? '1' : '0' ) }
				/>
			</div>
			{ allowCancel && (
				<FormField
					label={ __( 'Cancel up to', 'solo-booking' ) }
					hint={ __( 'After this point clients must contact you instead.', 'solo-booking' ) }
				>
					<select
						className="sb-input"
						value={ cutoffHours }
						onChange={ e => onChange( 'cancel_cutoff_hours', e.target.value ) }
					>
						{ withCurrent( CUTOFF_HOURS, cutoffHours ).map( hours => (
							<option key={ hours } value={ hours }>
								{ hours === 0
									? __( 'Any time before the appointment', 'solo-booking' )
									: sprintf(
											/* translators: %s: e.g. "24 hours" */
											__( '%s before the appointment', 'solo-booking' ),
											hoursLabel( hours ),
									  ) }
							</option>
						) ) }
					</select>
				</FormField>
			) }

			{ emailDefaults && (
				<EmailContentSection
					settings={ settings }
					onChange={ onChange }
					defaults={ emailDefaults }
				/>
			) }

			<SaveRow onSave={ onSave } isLoading={ isLoading } />
		</div>
	);
};

export default NotificationsPanel;
