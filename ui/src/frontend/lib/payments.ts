import { __, sprintf } from '@wordpress/i18n';
import { getConfig, type PaymentChoice } from '../types';

export function availablePaymentMethods(): PaymentChoice[] {
	const config = getConfig();
	const hasKey = !! config.stripe_key;
	const acceptCard = config.accept_card ?? hasKey;
	const acceptCash = config.accept_cash ?? true;
	const methods: PaymentChoice[] = [];
	if ( acceptCard && hasKey ) {
		methods.push( 'stripe' );
	}
	if ( acceptCash ) {
		methods.push( 'cash' );
	}
	return methods;
}

export function paymentUnavailableNotice(): string {
	const { business_name: name, business_email: email } = getConfig();
	const contact = [ name, email ].filter( Boolean ).join( ' · ' );
	const base = __( "This service can't be booked online right now.", 'solo-booking' );
	if ( ! contact ) {
		return `${ base } ${ __( 'Please contact us to book.', 'solo-booking' ) }`;
	}
	return `${ base } ${ sprintf(
		/* translators: %s: business name and email */
		__( 'Please contact %s.', 'solo-booking' ),
		contact,
	) }`;
}
