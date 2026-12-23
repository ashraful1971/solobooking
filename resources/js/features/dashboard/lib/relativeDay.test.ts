// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { relativeDayTime } from './relativeDay';

describe( 'relativeDayTime', () => {
	it( 'names today, tomorrow and yesterday', () => {
		expect( relativeDayTime( '2026-12-16 10:00:00', '2026-12-16', '10:00 AM' ) ).toBe(
			'Today at 10:00 AM',
		);
		expect( relativeDayTime( '2026-12-17 10:00:00', '2026-12-16', '10:00 AM' ) ).toBe(
			'Tomorrow at 10:00 AM',
		);
		expect( relativeDayTime( '2026-12-15 15:00:00', '2026-12-16', '3:00 PM' ) ).toBe(
			'Yesterday at 3:00 PM',
		);
	} );

	it( 'uses the date further out', () => {
		expect( relativeDayTime( '2026-12-10 09:00:00', '2026-12-16', '9:00 AM' ) ).toMatch( /Dec/ );
	} );
} );
