import { __, sprintf } from '@wordpress/i18n';
import type { IconName } from '@/components/atoms/Icon';
import { EMAIL_KINDS, emailKindLabel, type EmailKind } from './lib/templates';

export type SectionId =
	| 'profile'
	| 'payments'
	| 'availability'
	| 'rules'
	| 'booking-form'
	| 'notifications'
	| 'templates';

export interface SettingField {
	key: string;
	label: string;
	/** Search words, space separated. */
	terms: string;
}

export interface SettingsSection {
	id: SectionId;
	group: string;
	label: string;
	icon: IconName;
	intro: string;
	fields: SettingField[];
}

export const SECTION_IDS: readonly SectionId[] = [
	'profile',
	'payments',
	'availability',
	'rules',
	'booking-form',
	'notifications',
	'templates',
];

export const isSectionId = ( value: unknown ): value is SectionId =>
	typeof value === 'string' && ( SECTION_IDS as readonly string[] ).includes( value );

// One index for navigation, search, unsaved markers and validation routing.
// Reference: design-concepts/coast-v8/settings.js (areas).
export const sections = (): SettingsSection[] => {
	const business = __( 'Business', 'solo-booking' );
	const bookings = __( 'Bookings', 'solo-booking' );
	const communication = __( 'Communication', 'solo-booking' );

	return [
		{
			id: 'profile',
			group: business,
			label: __( 'Business profile', 'solo-booking' ),
			icon: 'person',
			intro: __( 'Your details, contact email and time zone.', 'solo-booking' ),
			fields: [
				{
					key: 'name',
					label: __( 'Full name', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'owner personal', 'solo-booking' ),
				},
				{
					key: 'business_name',
					label: __( 'Business name', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'company studio', 'solo-booking' ),
				},
				{
					key: 'bio',
					label: __( 'Short bio', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'about description biography', 'solo-booking' ),
				},
				{
					key: 'admin_email',
					label: __( 'Contact email', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'address admin', 'solo-booking' ),
				},
				{
					key: 'business_timezone',
					label: __( 'Time zone', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'timezone city region location local time', 'solo-booking' ),
				},
			],
		},
		{
			id: 'payments',
			group: business,
			label: __( 'Payments', 'solo-booking' ),
			icon: 'card',
			intro: __( 'Choose how clients pay for your services.', 'solo-booking' ),
			fields: [
				{
					key: 'currency',
					label: __( 'Currency', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __(
						'money dollar euro usd eur gbp aud inr chf cad pricing deposits prices',
						'solo-booking',
					),
				},
				{
					key: 'accept_cash',
					label: __( 'Accept cash', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'pay in person appointment payment methods', 'solo-booking' ),
				},
				{
					key: 'card_payments',
					label: __( 'Card payments', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __(
						'stripe connect publishable key secret webhook online API signing payment methods credit debit',
						'solo-booking',
					),
				},
			],
		},
		{
			id: 'availability',
			group: bookings,
			label: __( 'Availability', 'solo-booking' ),
			icon: 'calendar',
			intro: __( 'Set your regular hours and make changes for specific dates.', 'solo-booking' ),
			fields: [
				{
					key: 'availability',
					label: __( 'Weekly hours', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __(
						'work schedule opening working hours opening times weekdays weekends slots break lunch',
						'solo-booking',
					),
				},
				{
					key: 'exceptions',
					label: __( 'Time off & custom hours', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __(
						'holidays vacation block exceptions closed day leave days off custom dates',
						'solo-booking',
					),
				},
			],
		},
		{
			id: 'rules',
			group: bookings,
			label: __( 'Booking rules', 'solo-booking' ),
			icon: 'clock',
			intro: __( 'Decide when clients can book or cancel.', 'solo-booking' ),
			fields: [
				{
					key: 'buffer_after',
					label: __( 'Buffer after sessions', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'gap recovery break minutes spacing', 'solo-booking' ),
				},
				{
					key: 'min_notice',
					label: __( 'Minimum notice', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'lead time booking window', 'solo-booking' ),
				},
				{
					key: 'max_advance',
					label: __( 'Maximum advance booking', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'window days limit future days ahead', 'solo-booking' ),
				},
				{
					key: 'allow_customer_cancel',
					label: __( 'Allow cancellations', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'client cancel cancellation self service', 'solo-booking' ),
				},
				{
					key: 'cancel_cutoff_hours',
					label: __( 'Cancellation deadline', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'cutoff policy', 'solo-booking' ),
				},
			],
		},
		{
			id: 'booking-form',
			group: bookings,
			label: __( 'Booking form', 'solo-booking' ),
			icon: 'form',
			intro: __( 'Choose a design and what happens after booking.', 'solo-booking' ),
			fields: [
				{
					key: 'form_design',
					label: __( 'Form design', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'booking style appearance theme layout coast tempo bloom', 'solo-booking' ),
				},
				{
					key: 'success_message',
					label: __( 'Success message', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'confirmation thank you completed', 'solo-booking' ),
				},
				{
					key: 'redirect_url',
					label: __( 'Redirect URL', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'link website destination page', 'solo-booking' ),
				},
				{
					key: 'timezone_mode',
					label: __( 'Times shown to clients', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'time zone timezone visitor client local', 'solo-booking' ),
				},
			],
		},
		{
			id: 'notifications',
			group: communication,
			label: __( 'Notifications', 'solo-booking' ),
			icon: 'bell',
			intro: __( 'Choose when to email your clients and where replies go.', 'solo-booking' ),
			fields: [
				{
					key: 'notif_new_booking',
					label: __( 'Booking confirmation', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'new booking client email notification', 'solo-booking' ),
				},
				{
					key: 'reply_to_email',
					label: __( 'Reply-to email', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'reply to address inbox', 'solo-booking' ),
				},
				{
					key: 'reminder_hours',
					label: __( 'Reminder email', 'solo-booking' ),
					/* translators: search words, space separated */
					terms: __( 'reminders remind hours before appointment', 'solo-booking' ),
				},
			],
		},
		{
			id: 'templates',
			group: communication,
			label: __( 'Email templates', 'solo-booking' ),
			icon: 'mail',
			intro: __( 'Personalize the messages your clients receive.', 'solo-booking' ),
			fields: EMAIL_KINDS.flatMap( kind => [
				{
					key: `email_${ kind }_subject`,
					label: fieldLabel( kind, 'subject' ),
					/* translators: search words, space separated */
					terms: __( 'email title', 'solo-booking' ),
				},
				{
					key: `email_${ kind }_message`,
					label: fieldLabel( kind, 'message' ),
					/* translators: search words, space separated */
					terms: __( 'email body content placeholder variables', 'solo-booking' ),
				},
			] ),
		},
	];
};

function fieldLabel( kind: EmailKind, part: 'subject' | 'message' ): string {
	const name = emailKindLabel( kind );
	return part === 'subject'
		? sprintf(
				/* translators: %s: email type, e.g. "Reminder" */
				__( '%s subject', 'solo-booking' ),
				name,
		  )
		: sprintf(
				/* translators: %s: email type, e.g. "Reminder" */
				__( '%s message', 'solo-booking' ),
				name,
		  );
}

export const sectionOfKey = ( key: string ): SectionId | undefined => {
	if ( key.startsWith( 'exception:' ) ) {
		return 'availability';
	}
	return sections().find( section => section.fields.some( field => field.key === key ) )?.id;
};
