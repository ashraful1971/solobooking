import AxeBuilder from '@axe-core/playwright';
import { test, expect } from './support/fixtures';
import { dayAhead } from './support/dates';
import { uniqueEmail } from './support/run-id';
import { resetData, seedBooking, seedBookingAt } from './support/wp';

const DASHBOARD = '/wp-admin/admin.php?page=solo-booking#/dashboard';

test.describe( 'dashboard', () => {
	test.beforeAll( () => {
		resetData( 'fixture' );
	} );

	// The suite purges its own bookings after every test, so each one seeds what it needs.
	test.beforeEach( () => {
		const tomorrow = dayAhead( 1 ).iso;
		seedBooking( uniqueEmail( 'dash-a' ), tomorrow, '10:00' );
		seedBooking( uniqueEmail( 'dash-b' ), tomorrow, '15:00' );
	} );

	test.afterAll( () => {
		resetData( 'fixture' );
	} );

	test( 'greets the owner and features the next booking', async ( { page } ) => {
		await page.goto( DASHBOARD );

		await expect( page.getByRole( 'heading', { level: 1 } ) ).toHaveText( /^Good (morning|afternoon|evening)/ );
		const hero = page.getByRole( 'region', { name: 'Next appointment' } );
		await expect( hero ).toContainText( 'Up next' );
		await expect( hero ).toContainText( 'tomorrow' );
		await expect( hero.getByRole( 'heading', { level: 2 } ) ).toHaveText( 'E2E Seeded' );
		await expect( hero.getByRole( 'button', { name: 'Play my day' } ) ).toHaveCount( 0 );
	} );

	test( 'View booking opens the booking and Escape returns focus', async ( { page } ) => {
		await page.goto( DASHBOARD );
		const view = page.getByRole( 'button', { name: 'View booking' } );

		await view.click();
		await expect( page.getByRole( 'dialog', { name: 'Booking details' } ) ).toBeVisible();
		await page.keyboard.press( 'Escape' );

		await expect( page.getByRole( 'dialog' ) ).toHaveCount( 0 );
		await expect( view ).toBeFocused();
	} );

	test( 'choosing a day lists its bookings with an open gap between them', async ( { page } ) => {
		await page.goto( DASHBOARD );
		const tomorrow = new Date( `${ dayAhead( 1 ).iso }T12:00:00Z` );
		const label = new Intl.DateTimeFormat( 'en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' } ).format( tomorrow );

		await page.getByRole( 'button', { name: new RegExp( `^${ label }, 2 bookings` ) } ).click();

		const agenda = page.getByRole( 'region', { name: label } );
		await expect( agenda.getByText( 'E2E Seeded' ) ).toHaveCount( 2 );
		await expect( agenda.getByRole( 'button', { name: /open, / } ) ).toHaveCount( 1 );
		await expect( page.getByText( 'Booking hours' ) ).toBeVisible();
	} );

	test( 'the statistics period is kept in the URL and the breakdown adds up', async ( { page } ) => {
		await page.goto( DASHBOARD );
		const strip = page.getByRole( 'region', { name: 'Booking statistics' } );

		await strip.getByRole( 'button', { name: /Statistics range/ } ).click();
		await page.getByRole( 'menuitem', { name: 'Last 30 days' } ).click();
		await expect( page ).toHaveURL( /range=last_30_days/ );

		await page.reload();
		await expect( strip.getByRole( 'button', { name: /Last 30 days/ } ) ).toBeVisible();

		await strip.getByRole( 'button', { name: /View breakdown/ } ).click();
		const breakdown = page.getByRole( 'dialog', { name: 'Last 30 days' } );
		await expect( breakdown.getByRole( 'row' ) ).toHaveCount( 32 );
		await expect( breakdown.getByRole( 'link', { name: 'Open payments' } ) ).toHaveAttribute( 'href', /payments\?range=last_30_days/ );
	} );

	test( 'the layout menu hides and restores the statistics strip', async ( { page } ) => {
		await page.goto( DASHBOARD );
		const strip = page.getByRole( 'region', { name: 'Booking statistics' } );
		await expect( strip ).toBeVisible();

		await page.getByRole( 'button', { name: 'Dashboard layout' } ).click();
		await page.getByRole( 'switch', { name: 'Booking statistics' } ).click();
		await expect( strip ).toHaveCount( 0 );

		await page.getByRole( 'switch', { name: 'Booking statistics' } ).click();
		await expect( strip ).toBeVisible();
	} );

	test( 'shows the Needs attention panel', async ( { page } ) => {
		await page.goto( DASHBOARD );

		await expect( page.getByRole( 'region', { name: /Needs attention|All caught up/ } ) ).toBeVisible();
	} );

	test( 'a failed load offers a retry that restores the page', async ( { page } ) => {
		let fail = true;
		await page.route( '**/solo-booking/v1/dashboard', route =>
			fail ? route.fulfill( { status: 500, contentType: 'application/json', body: '{"message":"boom"}' } ) : route.continue()
		);
		await page.goto( DASHBOARD );

		await expect( page.getByText( "We couldn't load your dashboard" ) ).toBeVisible();
		fail = false;
		await page.getByRole( 'button', { name: 'Try again' } ).click();

		await expect( page.getByText( 'Dashboard loaded', { exact: true } ) ).toBeVisible();
		await expect( page.getByRole( 'heading', { level: 1 } ) ).toBeFocused();
	} );
} );

// Bookings relative to "now" only make sense when they still fall on today's date (UTC fixture zone).
const lateInDay = () => new Date().getUTCHours() >= 20;
const LATE = 'needs the rest of the UTC day to stay on today';

// Seeding and page load take seconds and the page rounds to whole minutes, so countdowns are asserted +/- 1 minute.
test.describe( 'dashboard today', () => {
	test.skip( lateInDay(), LATE );

	test( 'the hero counts down with the clock and reads In progress once it starts', async ( { page } ) => {
		seedBookingAt( uniqueEmail( 'hero' ), 40 );
		await page.clock.install();
		await page.goto( DASHBOARD );
		const hero = page.getByRole( 'region', { name: 'Next appointment' } );

		await expect( hero ).toContainText( /Up next\s*in (39|40|41)m/ );
		await page.clock.fastForward( '10:00' );
		await expect( hero ).toContainText( /in (29|30|31)m/ );
		await page.clock.fastForward( '31:00' );
		await expect( hero ).toContainText( 'In progress' );
		await expect( hero ).toContainText( /\d+ min left/ );
	} );

	test( 'a running booking is in progress and later ones list with an open gap', async ( { page } ) => {
		seedBookingAt( uniqueEmail( 'run' ), -10 );
		seedBookingAt( uniqueEmail( 'later-a' ), 120 );
		seedBookingAt( uniqueEmail( 'later-b' ), 200 );
		await page.goto( DASHBOARD );
		const hero = page.getByRole( 'region', { name: 'Next appointment' } );
		const agenda = page.getByRole( 'region', { name: 'Later today' } );

		await expect( hero ).toContainText( /In progress.*(19|20|21) min left/s );
		await expect( agenda.getByText( 'E2E Seeded' ) ).toHaveCount( 2 );
		await expect( agenda.getByRole( 'button', { name: /New booking, .* open/ } ) ).toHaveCount( 1 );

		await agenda.getByRole( 'button', { name: /E2E Seeded/ } ).first().click();
		await expect( page.getByRole( 'dialog', { name: 'Booking details' } ) ).toBeVisible();
	} );

	test( 'a finished booking with cash owing needs attention until it is marked paid', async ( { page } ) => {
		seedBookingAt( uniqueEmail( 'cash' ), -120, { payment: 'cash' } );
		await page.goto( DASHBOARD );
		const panel = page.getByRole( 'region', { name: 'Needs attention' } );

		await expect( panel ).toContainText( 'Payment due' );
		await panel.getByRole( 'button', { name: /E2E Seeded/ } ).click();
		const details = page.getByRole( 'dialog', { name: 'Booking details' } );
		await details.getByRole( 'button', { name: 'Mark as paid' } ).click();
		const confirm = page.getByRole( 'dialog', { name: 'Record cash payment?' } );
		await confirm.getByRole( 'button', { name: 'Mark as paid' } ).click();
		await expect( confirm ).toBeHidden();
		await expect( page.getByText( 'Cash payment recorded' ).first() ).toBeVisible();

		await expect( page.getByRole( 'region', { name: 'All caught up' } ) ).toContainText( 'No bookings need your attention' );
	} );

	test( 'Play my day steps through bookings and gaps with the keyboard and auto-advances', async ( { page } ) => {
		seedBookingAt( uniqueEmail( 'tour-a' ), 40 );
		seedBookingAt( uniqueEmail( 'tour-b' ), 120 );
		await page.clock.install();
		await page.goto( DASHBOARD );
		const play = page.getByRole( 'button', { name: 'Play my day' } );

		await play.click();
		const tour = page.getByRole( 'dialog' );
		await expect( tour.getByText( '1 of 3' ) ).toBeVisible();
		await page.clock.fastForward( 3500 );
		await expect( tour.getByText( '2 of 3' ) ).toBeVisible();

		await page.keyboard.press( 'End' );
		await expect( tour.getByText( '3 of 3' ) ).toBeVisible();
		await expect( tour.getByRole( 'button', { name: 'Replay day preview' } ) ).toBeVisible();
		await page.keyboard.press( 'Home' );
		await expect( tour.getByText( '1 of 3' ) ).toBeVisible();

		await tour.getByRole( 'button', { name: 'View booking' } ).click();
		await expect( page.getByRole( 'dialog', { name: 'Booking details' } ) ).toBeVisible();
		await page.keyboard.press( 'Escape' );

	} );

	test( 'closing the day preview returns focus to Play my day', async ( { page } ) => {
		seedBookingAt( uniqueEmail( 'tour-focus' ), 40 );
		await page.goto( DASHBOARD );
		const play = page.getByRole( 'button', { name: 'Play my day' } );

		await play.click();
		await expect( page.getByRole( 'dialog' ) ).toBeVisible();
		await page.keyboard.press( 'Escape' );

		await expect( play ).toBeFocused();
	} );
} );

test.describe( 'dashboard with reduced motion', () => {
	test.skip( lateInDay(), LATE );
	test.use( { reducedMotion: 'reduce' } );

	test( 'the tour is a manual preview with no autoplay', async ( { page } ) => {
		seedBookingAt( uniqueEmail( 'calm-a' ), 40 );
		seedBookingAt( uniqueEmail( 'calm-b' ), 120 );
		await page.goto( DASHBOARD );

		await page.getByRole( 'button', { name: 'Preview my day' } ).click();
		const tour = page.getByRole( 'dialog' );
		await expect( tour.getByRole( 'button', { name: 'Pause' } ) ).toHaveCount( 0 );
		await page.waitForTimeout( 3800 );
		await expect( tour.getByText( '1 of 3' ) ).toBeVisible();
		await page.keyboard.press( 'ArrowRight' );
		await expect( tour.getByText( '2 of 3' ) ).toBeVisible();
	} );
} );

test.describe( 'dashboard clock and layout', () => {
	// A site with no bookings shows first-run onboarding, so the regular dashboard needs one.
	test.beforeAll( () => resetData( 'fixture' ) );
	test.beforeEach( () => {
		seedBooking( uniqueEmail( 'dash-layout' ), dayAhead( 1 ).iso, '10:00' );
	} );

	test.afterAll( () => {
		resetData( 'fixture' );
	} );

	test( 'crossing midnight refetches the dashboard', async ( { page } ) => {
		let requests = 0;
		await page.route( '**/solo-booking/v1/dashboard', route => {
			requests++;
			return route.continue();
		} );
		await page.clock.install();
		await page.goto( DASHBOARD );
		await expect( page.getByRole( 'heading', { level: 1 } ) ).toHaveText( /^Good / );
		const before = requests;

		await page.clock.fastForward( '24:00:00' );

		await expect.poll( () => requests ).toBeGreaterThan( before );
	} );

	for ( const [ width, height ] of [ [ 1920, 972 ], [ 1366, 768 ], [ 1024, 768 ], [ 820, 1180 ], [ 390, 844 ] ] ) {
		test( `fits without horizontal scroll at ${ width }px`, async ( { page } ) => {
			seedBookingAt( uniqueEmail( 'wide' ), 1500, { name: 'An Extraordinarily Long Client Name That Must Truncate Instead Of Overflowing The Row' } );
			await page.setViewportSize( { width, height } );
			await page.goto( DASHBOARD );
			const hero = page.getByRole( 'region', { name: 'Next appointment' } );
			await expect( hero ).toBeVisible();

			const { document: doc, viewport } = await page.evaluate( () => ( {
				document: document.documentElement.scrollWidth,
				viewport: window.innerWidth,
			} ) );
			expect( doc ).toBeLessThanOrEqual( viewport + 1 );

			const calendar = page.getByRole( 'region', { name: /\d{4}$/ } );
			const [ heroBox, calendarBox ] = [ await hero.boundingBox(), await calendar.boundingBox() ];
			if ( width <= 1000 ) {
				expect( calendarBox?.x ).toBe( heroBox?.x );
			} else {
				expect( calendarBox?.x ).toBeGreaterThan( ( heroBox?.x ?? 0 ) + ( heroBox?.width ?? 0 ) - 1 );
			}
			if ( width <= 390 ) {
				const box = await page.getByRole( 'button', { name: 'New booking' } ).first().boundingBox();
				expect( box?.height ).toBeGreaterThanOrEqual( 39 );
			}
		} );
	}

	test( 'mirrors under right-to-left without overflowing', async ( { page } ) => {
		seedBookingAt( uniqueEmail( 'rtl' ), 1500 );
		await page.setViewportSize( { width: 1366, height: 768 } );
		await page.goto( DASHBOARD );
		await expect( page.getByRole( 'region', { name: 'Next appointment' } ) ).toBeVisible();
		await page.evaluate( () => document.documentElement.setAttribute( 'dir', 'rtl' ) );

		const overflow = await page.evaluate( () => document.documentElement.scrollWidth - window.innerWidth );
		expect( overflow ).toBeLessThanOrEqual( 0 );
		const [ calendar, agenda ] = await Promise.all( [
			page.locator( '#dashboard-calendar-title' ).locator( 'xpath=ancestor::*[@aria-labelledby][1]' ).boundingBox(),
			page.getByRole( 'region', { name: 'Next appointment' } ).boundingBox(),
		] );
		expect( ( calendar?.x ?? 0 ) < ( agenda?.x ?? 0 ) ).toBe( true );
	} );

	test( 'has no axe violations and every control shows a focus ring', async ( { page } ) => {
		seedBookingAt( uniqueEmail( 'a11y' ), 1500 );
		await page.goto( DASHBOARD );
		await expect( page.getByRole( 'region', { name: 'Next appointment' } ) ).toBeVisible();

		const results = await new AxeBuilder( { page } )
			// V8 fades the adjacent-month days in the calendar on purpose (see design.md, known deviations).
			.include( '#solo-booking' )
			.exclude( '[aria-pressed]' )
			.analyze();
		expect( results.violations.map( v => `${ v.id }: ${ v.nodes.map( n => n.target.join( ' ' ) ).join( ', ' ) }` ) ).toEqual( [] );

		const unringed: string[] = [];
		await page.locator( '#solo-booking h1' ).focus();
		for ( let i = 0; i < 45; i++ ) {
			await page.keyboard.press( 'Tab' );
			const state = await page.evaluate( () => {
				const el = document.activeElement as HTMLElement;
				if ( ! el || ! el.closest( '#solo-booking' ) ) {
					return null;
				}
				const style = getComputedStyle( el );
				const ringed = style.outlineStyle !== 'none' || style.boxShadow !== 'none';
				return ringed ? 'ok' : `${ el.tagName } ${ el.getAttribute( 'aria-label' ) ?? el.textContent?.trim().slice( 0, 30 ) }`;
			} );
			if ( state && state !== 'ok' ) {
				unringed.push( state );
			}
		}
		expect( unringed ).toEqual( [] );
	} );
} );
