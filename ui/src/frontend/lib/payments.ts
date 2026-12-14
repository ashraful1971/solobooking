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
