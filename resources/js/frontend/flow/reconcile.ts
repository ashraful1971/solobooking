export type Reconciled = 'approved' | 'pending' | 'failed';

interface Options {
	attempts?: number;
	intervalMs?: number;
	sleep?: ( ms: number ) => Promise< void >;
}

const wait = ( ms: number ) => new Promise< void >( resolve => setTimeout( resolve, ms ) );

/**
 * Polls the server's booking status after a card payment: `approved` stops at once, a
 * cancelled, expired or rejected booking fails, and a webhook that has not arrived yet ends as `pending`.
 * @param read               Reads the current status; a rejection counts as an attempt.
 * @param options            Attempts, interval and an injectable sleep.
 * @param options.attempts
 * @param options.intervalMs
 * @param options.sleep
 */
export async function waitForApproval(
	read: () => Promise< string >,
	{ attempts = 8, intervalMs = 1500, sleep = wait }: Options = {},
): Promise< Reconciled > {
	for ( let attempt = 0; attempt < attempts; attempt++ ) {
		if ( attempt > 0 ) {
			await sleep( intervalMs );
		}
		let status = '';
		try {
			status = await read();
		} catch {
			continue;
		}
		if ( status === 'approved' ) {
			return 'approved';
		}
		// `rejected` is the webhook's answer when the slot was taken while the card was charged.
		if ( status === 'cancelled' || status === 'expired' || status === 'rejected' ) {
			return 'failed';
		}
	}
	return 'pending';
}
