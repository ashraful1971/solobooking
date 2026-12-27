import { _n, sprintf } from '@wordpress/i18n';

export const countText = ( count: number ): string =>
	sprintf(
		/* translators: %d: number of payments */
		_n( '%d payment', '%d payments', count, 'solo-booking' ),
		count,
	);
