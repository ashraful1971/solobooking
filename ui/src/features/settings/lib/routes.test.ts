// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { legacyTabToPath, parseSettingsPath, settingsPath, targetPart } from './routes';
import { isInAppLeave } from './leave';
import { routeToSubmenuHref } from '@/layout/menu';

const state = { allowCancel: true, redirectMode: 'message' as const };

describe( 'settings routes', () => {
	it( 'parses known sections and rejects others', () => {
		expect( parseSettingsPath( 'availability', 'time-off' ) ).toEqual( {
			section: 'availability',
			part: 'time-off',
		} );
		expect( parseSettingsPath( 'nope' ) ).toBeNull();
		expect( parseSettingsPath() ).toBeNull();
		expect( settingsPath( 'templates', 'reminder' ) ).toBe( '/settings/templates/reminder' );
	} );

	it( 'maps legacy tabs and keeps the setup step', () => {
		expect( legacyTabToPath( '?tab=availability&step=hours' ) ).toBe(
			'/settings/availability?step=hours',
		);
		expect( legacyTabToPath( '?tab=payments&step=payments' ) ).toBe(
			'/settings/payments?step=payments',
		);
		expect( legacyTabToPath( '?section=availability' ) ).toBe( '/settings/availability' );
		expect( legacyTabToPath( '?tab=whatever' ) ).toBe( '/settings/profile' );
		expect( legacyTabToPath( '' ) ).toBe( '/settings/profile' );
	} );

	it( 'resolves where a field lands', () => {
		expect( targetPart( 'availability', 'exceptions', state ) ).toEqual( {
			section: 'availability',
			part: 'time-off',
			target: 'exceptions',
		} );
		expect( targetPart( 'templates', 'email_reminder_message', state ) ).toEqual( {
			section: 'templates',
			part: 'reminder',
			target: 'email_reminder_message',
		} );
		expect(
			targetPart( 'rules', 'cancel_cutoff_hours', { ...state, allowCancel: false } ).target,
		).toBe( 'allow_customer_cancel' );
		expect( targetPart( 'rules', 'cancel_cutoff_hours', state ).target ).toBe(
			'cancel_cutoff_hours',
		);
		expect( targetPart( 'booking-form', 'redirect_url', state ).target ).toBe( 'use-redirect' );
		expect(
			targetPart( 'booking-form', 'success_message', { ...state, redirectMode: 'redirect' } )
				.target,
		).toBe( 'use-message' );
		expect( targetPart( 'profile', '', state ) ).toEqual( {
			section: 'profile',
			target: undefined,
		} );
	} );

	it( 'maps every settings path to the Settings submenu', () => {
		expect( routeToSubmenuHref( '/settings/availability/time-off' ) ).toBe(
			'admin.php?page=solo-booking#/settings',
		);
	} );
} );

describe( 'leave guard', () => {
	const here = new URL(
		'https://example.com/wp-admin/admin.php?page=solo-booking#/settings/profile',
	);

	it( 'catches links to other screens of the app', () => {
		expect( isInAppLeave( 'admin.php?page=solo-booking#/bookings', here ) ).toBe( true );
		expect( isInAppLeave( '#/dashboard', here ) ).toBe( true );
	} );

	it( 'ignores settings links, other pages and other sites', () => {
		expect( isInAppLeave( '#/settings/rules', here ) ).toBe( false );
		expect( isInAppLeave( 'admin.php?page=solo-booking#/settings', here ) ).toBe( false );
		expect( isInAppLeave( 'edit.php', here ) ).toBe( false );
		expect(
			isInAppLeave( 'https://other.test/wp-admin/admin.php?page=solo-booking#/bookings', here ),
		).toBe( false );
	} );
} );
