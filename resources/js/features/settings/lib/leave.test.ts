// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { isInAppLeave } from './leave';

const here = new URL( 'https://x.test/wp-admin/admin.php?page=solo-booking#/settings/profile' );

describe( 'isInAppLeave', () => {
	it( 'is true for another hash route of this screen', () => {
		expect( isInAppLeave( '#/bookings', here ) ).toBe( true );
		expect(
			isInAppLeave( 'https://x.test/wp-admin/admin.php?page=solo-booking#/services', here ),
		).toBe( true );
	} );
	it( 'is false inside Settings', () => {
		expect( isInAppLeave( '#/settings', here ) ).toBe( false );
		expect( isInAppLeave( '#/settings/availability/time-off', here ) ).toBe( false );
		expect( isInAppLeave( '#/settings?tab=payments', here ) ).toBe( false );
	} );
	it( 'is false for full page loads and other origins (beforeunload covers them)', () => {
		expect( isInAppLeave( 'https://x.test/wp-admin/edit.php', here ) ).toBe( false );
		expect( isInAppLeave( 'https://x.test/wp-admin/admin.php?page=other#/bookings', here ) ).toBe(
			false,
		);
		expect( isInAppLeave( 'https://y.test/wp-admin/admin.php?page=solo-booking#/x', here ) ).toBe(
			false,
		);
	} );
	it( 'is false for an empty hash', () => {
		expect( isInAppLeave( 'https://x.test/wp-admin/admin.php?page=solo-booking', here ) ).toBe(
			false,
		);
	} );
} );
