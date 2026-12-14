import { __ } from '@wordpress/i18n';
import FormField from '@/components/molecules/FormField';
import SectionHeader from '@/components/molecules/SectionHeader';
import SaveRow from '@/components/molecules/SaveRow';
import Toggle from '@/components/atoms/Toggle';

interface NotificationsPanelProps {
	settings: Record< string, string >;
	onChange: ( key: string, val: string ) => void;
	onSave: () => void;
	isLoading: boolean;
}

const NotificationsPanel = ( {
	settings,
	onChange,
	onSave,
	isLoading,
}: NotificationsPanelProps ) => {
	const emailClient = settings.notif_new_booking !== 'false';
	const replyTo = settings.reply_to_email ?? '';

	return (
		<div style={ { display: 'flex', flexDirection: 'column', gap: 22 } }>
			<SectionHeader
				title={ __( 'Notifications', 'solo-booking' ) }
				sub={ __( 'Emails sent when a booking is made', 'solo-booking' ) }
			/>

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
				<Toggle
					value={ emailClient }
					onChange={ v => onChange( 'notif_new_booking', String( v ) ) }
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
					placeholder="you@example.com"
				/>
			</FormField>

			<SaveRow onSave={ onSave } isLoading={ isLoading } />
		</div>
	);
};

export default NotificationsPanel;
