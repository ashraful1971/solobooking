import { test, expect, newCustomerPage } from './support/fixtures';
import { dayAhead } from './support/dates';
import { fillDetails, openBookingForm, pickDayAndFirstSlot } from './support/booking-form';
import { uniqueEmail } from './support/run-id';

test( 'the booking form fits and works on a 390px phone', async ( { browser } ) => {
	const phone = await newCustomerPage( browser, {
		viewport: { width: 390, height: 844 },
		isMobile: true,
		hasTouch: true,
	} );

	const hasHorizontalScroll = () =>
		phone.evaluate( () => document.documentElement.scrollWidth > document.documentElement.clientWidth );

	await openBookingForm( phone );
	expect( await hasHorizontalScroll() ).toBe( false );

	await pickDayAndFirstSlot( phone, dayAhead( 2 ) );
	await fillDetails( phone, { name: 'E2E Mobile', phone: '5550104', email: uniqueEmail( 'mobile' ) } );
	expect( await hasHorizontalScroll() ).toBe( false );

	const controls = phone.locator( '#solo-booking' ).locator( 'select, input, textarea, button' );
	const boxes = await controls.evaluateAll( elements =>
		elements
			.map( element => element.getBoundingClientRect() )
			.filter( box => box.width > 0 )
			.map( box => ( { left: box.left, right: box.right } ) ),
	);
	expect( boxes.length ).toBeGreaterThan( 5 );
	for ( const box of boxes ) {
		expect( box.left ).toBeGreaterThanOrEqual( 0 );
		expect( box.right ).toBeLessThanOrEqual( 390 );
	}

	const submit = phone.getByRole( 'button', { name: 'Book now' } );
	await submit.scrollIntoViewIfNeeded();
	await expect( submit ).toBeInViewport();
	const size = await submit.boundingBox();
	expect( size?.height ).toBeGreaterThanOrEqual( 44 );

	await phone.context().close();
} );
