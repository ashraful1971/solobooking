import { __ } from '@wordpress/i18n';
import {
	FieldPair,
	GroupTitle,
	Grouping,
	LinkRow,
	SelectField,
	TextField,
	ToggleRow,
	withValue,
} from '../components/parts';
import { hoursBeforeLabel, reminderOptions } from '../lib/options';
import { fieldId, type SectionProps } from '../types';

const NotificationsSection = ( { values, set, blur, errors, go }: SectionProps ) => (
	<>
		<Grouping>
			<GroupTitle icon="mail">{ __( 'Client emails', 'solo-booking' ) }</GroupTitle>
			<ToggleRow
				id={ fieldId( 'notif_new_booking' ) }
				title={ __( 'Booking confirmation', 'solo-booking' ) }
				hint={ __( 'Email the client when they book an appointment.', 'solo-booking' ) }
				checked={ values.notif_new_booking }
				onChange={ checked => set( 'notif_new_booking', checked ) }
			/>
			<FieldPair>
				<TextField
					id={ fieldId( 'reply_to_email' ) }
					label={ __( 'Reply-to email', 'solo-booking' ) }
					hint={ __( 'Leave blank to use your contact email.', 'solo-booking' ) }
					type="email"
					placeholder={ values.admin_email }
					value={ values.reply_to_email }
					onChange={ value => set( 'reply_to_email', value ) }
					onBlur={ () => blur( 'reply_to_email' ) }
					error={ errors.reply_to_email }
				/>
				<SelectField
					id={ fieldId( 'reminder_hours' ) }
					label={ __( 'Reminder email', 'solo-booking' ) }
					hint={ __( 'Send one reminder before the appointment.', 'solo-booking' ) }
					value={ values.reminder_hours }
					options={ withValue(
						reminderOptions(),
						values.reminder_hours,
						hoursBeforeLabel( Number( values.reminder_hours ) || 0 ),
					) }
					onChange={ value => set( 'reminder_hours', value ) }
				/>
			</FieldPair>
		</Grouping>
		<Grouping className="sb-settings-related">
			<LinkRow
				icon="mail"
				title={ __( 'Email templates', 'solo-booking' ) }
				hint={ __( 'Edit the subject and message for each email.', 'solo-booking' ) }
				onClick={ () => go( 'templates' ) }
			/>
			<LinkRow
				icon="clock"
				title={ __( 'Cancellation rules', 'solo-booking' ) }
				hint={ __( 'Manage the cancellation link and deadline.', 'solo-booking' ) }
				onClick={ () => go( 'rules', 'allow_customer_cancel' ) }
			/>
		</Grouping>
	</>
);

export default NotificationsSection;
