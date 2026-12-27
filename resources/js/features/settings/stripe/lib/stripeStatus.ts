import { __ } from '@wordpress/i18n';

/** Server-computed (`GET /options` → `stripe`). Flags only: secrets never reach the browser. */
export interface StripeStatus {
	publishable_key_set: boolean;
	secret_key_set: boolean;
	webhook_secret_set: boolean;
	mode: 'test' | 'live' | null;
	mode_mismatch: boolean;
	ready: boolean;
	webhook_url: string;
	webhook_events: string[];
	webhook_url_secure: boolean;
}

export type StripeKeyField =
	| 'stripe_publishable_key'
	| 'stripe_secret_key'
	| 'stripe_webhook_secret';

export const STRIPE_FIELDS: readonly StripeKeyField[] = [
	'stripe_publishable_key',
	'stripe_secret_key',
	'stripe_webhook_secret',
];

export type CheckError = 'missing_keys' | 'invalid_key' | 'permission' | 'network' | 'unexpected';

export interface CheckResult {
	ok: boolean;
	mode: 'test' | 'live' | null;
	error: CheckError | null;
	message: string;
	/** What is wrong with the webhook endpoint in Stripe, when the key itself works. */
	warning: string | null;
}

export type ConnectionState = 'connected' | 'attention' | 'incomplete' | 'not_connected';

export const emptyStripeStatus = (): StripeStatus => ( {
	publishable_key_set: false,
	secret_key_set: false,
	webhook_secret_set: false,
	mode: null,
	mode_mismatch: false,
	ready: false,
	webhook_url: '',
	webhook_events: [],
	webhook_url_secure: true,
} );

const flags = ( stripe: StripeStatus ): Record< StripeKeyField, boolean > => ( {
	stripe_publishable_key: stripe.publishable_key_set,
	stripe_secret_key: stripe.secret_key_set,
	stripe_webhook_secret: stripe.webhook_secret_set,
} );

export const isSaved = ( stripe: StripeStatus, field: StripeKeyField ): boolean =>
	flags( stripe )[ field ];

export const connectionState = ( stripe: StripeStatus ): ConnectionState => {
	// Test and live keys together can't take a payment: never shown as connected.
	if ( stripe.mode_mismatch ) {
		return 'attention';
	}
	if ( stripe.ready ) {
		return 'connected';
	}
	return Object.values( flags( stripe ) ).some( Boolean ) ? 'incomplete' : 'not_connected';
};

export const fieldLabel = ( field: StripeKeyField ): string =>
	( {
		stripe_publishable_key: __( 'Publishable key', 'solo-booking' ),
		stripe_secret_key: __( 'Secret key', 'solo-booking' ),
		stripe_webhook_secret: __( 'Webhook signing secret', 'solo-booking' ),
	} )[ field ];

export const missingLabels = ( stripe: StripeStatus ): string[] =>
	STRIPE_FIELDS.filter( field => ! isSaved( stripe, field ) ).map( fieldLabel );

export const stateLabel = ( state: ConnectionState ): string =>
	( {
		connected: __( 'Connected', 'solo-booking' ),
		attention: __( 'Needs attention', 'solo-booking' ),
		incomplete: __( 'Incomplete', 'solo-booking' ),
		not_connected: __( 'Not connected', 'solo-booking' ),
	} )[ state ];

export const modeLabel = ( mode: StripeStatus[ 'mode' ] ): string | null => {
	if ( mode === 'live' ) {
		return __( 'Live mode', 'solo-booking' );
	}
	return mode === 'test' ? __( 'Test mode', 'solo-booking' ) : null;
};

/**
 * The server sends the sentence; this is the fallback for a missing or unknown one.
 * @param result
 */
export const checkMessage = ( result: Pick< CheckResult, 'error' | 'message' > ): string => {
	if ( result.message ) {
		return result.message;
	}
	switch ( result.error ) {
		case 'missing_keys':
			return __( 'Save your secret key first.', 'solo-booking' );
		case 'invalid_key':
			return __(
				'Stripe rejected the saved secret key. Check it in your Stripe dashboard and save it again.',
				'solo-booking',
			);
		case 'permission':
			return __(
				'Stripe accepted the key but it can’t read your account. Card payments may still work if the key can create payments.',
				'solo-booking',
			);
		case 'network':
			return __( 'Couldn’t reach Stripe. Try again in a moment.', 'solo-booking' );
		case null:
			return __( 'Your secret key works.', 'solo-booking' );
		default:
			return __( 'Something went wrong while checking Stripe.', 'solo-booking' );
	}
};

export const MISMATCH_MESSAGE = (): string =>
	__(
		'Your publishable and secret keys come from different modes (test and live). Card payments are off until both keys come from the same mode.',
		'solo-booking',
	);

export const THROTTLED_MESSAGE = (): string =>
	__( 'Too many checks. Wait a minute and try again.', 'solo-booking' );
