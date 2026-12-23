import { __, sprintf } from '@wordpress/i18n';
import Dialog from '@/components/organisms/Dialog';
import { emailKey, fillPlaceholders, type EmailDefaults, type EmailKind } from '../lib/templates';
import { businessToday } from '../lib/preview';
import type { SettingsValues } from '../lib/values';
import { Ticket, sampleClient, sampleWhen, usePreviewServices } from './PreviewParts';

interface EmailPreviewDialogProps {
	kind: EmailKind;
	values: SettingsValues;
	defaults: EmailDefaults;
	onClose: () => void;
}

// Reference: design-concepts/coast-v8/settings.js (preview, templates) and settings-email-preview.png.
// Plain text only: the message is rendered as text with its line breaks, never as HTML.
const EmailPreviewDialog = ( { kind, values, defaults, onClose }: EmailPreviewDialogProps ) => {
	const { services } = usePreviewServices();
	const client = sampleClient();
	const service = services[ 0 ]?.name ?? __( 'Consultation', 'solo-booking' );
	const when = sampleWhen( businessToday( values.business_timezone ) );
	const sample = {
		customer_name: client,
		service,
		business_name: values.business_name.trim() || values.name,
		date_time: when,
	};
	const text = ( part: 'subject' | 'message' ) =>
		fillPlaceholders( values[ emailKey( kind, part ) ].trim() || defaults[ kind ][ part ], sample );

	return (
		<Dialog
			open
			onOpenChange={ open => ! open && onClose() }
			// The opener gets focus back from the parent (hooks/useOpener).
			onCloseAutoFocus={ event => event.preventDefault() }
			title={ __( 'Email preview', 'solo-booking' ) }
		>
			<div className="sb-settings-client-view">
				<small>
					{ sprintf(
						/* translators: 1: sample client name, 2: reply-to email address */
						__( 'To %1$s · Reply to %2$s', 'solo-booking' ),
						client,
						values.reply_to_email || values.admin_email,
					) }
				</small>
				<h3>{ text( 'subject' ) }</h3>
				<p>{ text( 'message' ) }</p>
				<Ticket icon="calendar" title={ service } detail={ when } />
				<small>{ __( 'Sample email only. Nothing will be sent.', 'solo-booking' ) }</small>
			</div>
		</Dialog>
	);
};

export default EmailPreviewDialog;
