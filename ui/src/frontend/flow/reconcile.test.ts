// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it, jest } from '@jest/globals';
import { waitForApproval } from './reconcile';

const sleep = () => Promise.resolve();

describe( 'waitForApproval', () => {
	it( 'stops as soon as the booking is approved', async () => {
		const read = jest
			.fn< () => Promise< string > >()
			.mockResolvedValueOnce( 'pending' )
			.mockResolvedValueOnce( 'approved' );
		expect( await waitForApproval( read, { sleep } ) ).toBe( 'approved' );
		expect( read ).toHaveBeenCalledTimes( 2 );
	} );

	it( 'ends pending after 8 reads', async () => {
		const read = jest.fn< () => Promise< string > >().mockResolvedValue( 'pending' );
		expect( await waitForApproval( read, { sleep } ) ).toBe( 'pending' );
		expect( read ).toHaveBeenCalledTimes( 8 );
	} );

	it( 'fails at once when the webhook rejected the booking', async () => {
		const read = jest.fn( () => Promise.resolve( 'rejected' ) );
		expect( await waitForApproval( read, { sleep } ) ).toBe( 'failed' );
		expect( read ).toHaveBeenCalledTimes( 1 );
	} );

	it( 'fails for an expired booking and counts network errors as attempts', async () => {
		expect( await waitForApproval( () => Promise.resolve( 'expired' ), { sleep } ) ).toBe(
			'failed',
		);
		const read = jest.fn< () => Promise< string > >().mockRejectedValue( new Error( 'offline' ) );
		expect( await waitForApproval( read, { sleep, attempts: 3 } ) ).toBe( 'pending' );
		expect( read ).toHaveBeenCalledTimes( 3 );
	} );
} );
