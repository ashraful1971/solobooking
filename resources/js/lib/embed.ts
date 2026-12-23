import { __ } from '@wordpress/i18n';

// Pure on purpose: the block editor bundle and the admin dialogs share it, and it must not
// pull in React Query. A Jest test pins BLOCK_NAME to block.json.
export const BLOCK_NAME = 'solo-booking/booking-form';

export const blockTitle = (): string => __( 'Booking form', 'solo-booking' );

export const shortcode = ( design?: string ): string =>
	design ? `[solo-booking design="${ design }"]` : '[solo-booking]';

export interface EmbedGuidance {
	block: string;
	shortcode: string;
}

export const embedGuidance = (): EmbedGuidance => ( {
	block: __(
		'In the WordPress editor, choose +, search for Booking form and insert the Solo Booking block.',
		'solo-booking',
	),
	shortcode: __( 'Paste this into a Shortcode block on any page or post.', 'solo-booking' ),
} );

export const ONE_METHOD_NOTE = __(
	'Use one method per page. Publish the page to make the form visible.',
	'solo-booking',
);
