// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { ApiError } from '@/lib/api';
import { isSlotConflict, slotTime, visibleChips } from './slots';

describe( 'slotTime', () => {
	it( 'reads the start of a range or a plain time', () => {
		expect( slotTime( '10:00:00-11:00:00' ) ).toBe( '10:00' );
		expect( slotTime( '09:30' ) ).toBe( '09:30' );
	} );
} );

describe( 'isSlotConflict', () => {
	it( 'recognises only the slot_unavailable code', () => {
		expect( isSlotConflict( new ApiError( 'Taken', 409, 'slot_unavailable' ) ) ).toBe( true );
		expect( isSlotConflict( new ApiError( 'Bad', 422 ) ) ).toBe( false );
		expect( isSlotConflict( new Error( 'x' ) ) ).toBe( false );
	} );
} );

describe( 'visibleChips', () => {
	const slots = [ '09:00-10:00', '11:00-12:00' ];
	it( 'keeps the edited booking start on its own date and service', () => {
		const current = { date: '2026-12-17', time: '10:00', bookingTypeId: 2 };
		expect( visibleChips( slots, '2026-12-17', 2, current, null ) ).toEqual( [
			'09:00',
			'10:00',
			'11:00',
		] );
		expect( visibleChips( slots, '2026-12-18', 2, current, null ) ).toEqual( [ '09:00', '11:00' ] );
		expect( visibleChips( slots, '2026-12-17', 3, current, null ) ).toEqual( [ '09:00', '11:00' ] );
	} );
	it( 'drops a time that was just taken', () => {
		expect(
			visibleChips( slots, '2026-12-17', 2, null, { date: '2026-12-17', time: '09:00' } ),
		).toEqual( [ '11:00' ] );
	} );
} );
