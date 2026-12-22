import { test, expect, newCustomerPage } from './support/fixtures';
import { dayAhead } from './support/dates';
import {
	bookingForm,
	fillDetails,
	hasHorizontalScroll,
	openBookingForm,
	pickDayAndFirstSlot,
	submitButton,
	type Design,
} from './support/booking-form';
import { uniqueEmail } from './support/run-id';
import { setDesign } from './support/wp';

test.afterEach( () => setDesign( '' ) );

for ( const design of [ 'coast', 'bloom', 'tempo' ] as Design[] ) {
	test( `the ${ design } form fits and works on a 390px phone`, async ( { browser } ) => {
		setDesign( design );
		const phone = await newCustomerPage( browser, {
			viewport: { width: 390, height: 844 },
			isMobile: true,
			hasTouch: true,
		} );

		await openBookingForm( phone );
		await expect( bookingForm( phone ) ).toHaveAttribute( 'data-design', design );
		expect( await hasHorizontalScroll( phone ) ).toBe( false );

		const slots = bookingForm( phone ).locator( '.hours > .slots button.time' );
		await expect( slots.first() ).toBeVisible();
		// Entrance animations scale the slots for a moment; measure the settled layout.
		await phone.evaluate( () => Promise.all( document.getAnimations().map( animation => animation.finished.catch( () => undefined ) ) ) );
		for ( const box of await slots.evaluateAll( nodes => nodes.map( node => node.getBoundingClientRect().height ) ) ) {
			expect( box ).toBeGreaterThanOrEqual( 44 );
		}

		await pickDayAndFirstSlot( phone, dayAhead( 2 ) );
		await fillDetails( phone, { name: 'E2E Mobile', phone: '5550104', email: uniqueEmail( `mobile-${ design }` ) } );
		expect( await hasHorizontalScroll( phone ) ).toBe( false );

		const controls = bookingForm( phone ).locator( 'select, input, textarea, button' );
		const boxes = await controls.evaluateAll( elements =>
			elements
				.map( element => element.getBoundingClientRect() )
				.filter( box => box.width > 0 )
				.map( box => ( { left: box.left, right: box.right } ) ),
		);
		expect( boxes.length ).toBeGreaterThan( 4 );
		for ( const box of boxes ) {
			expect( box.left ).toBeGreaterThanOrEqual( 0 );
			expect( box.right ).toBeLessThanOrEqual( 390 );
		}

		const submit = submitButton( phone );
		await submit.scrollIntoViewIfNeeded();
		await expect( submit ).toBeInViewport();
		expect( ( await submit.boundingBox() )?.height ).toBeGreaterThanOrEqual( 44 );

		// Inputs are 16px so iOS does not zoom on focus.
		expect( await bookingForm( phone ).getByLabel( 'Email' ).evaluate( node => getComputedStyle( node ).fontSize ) ).toBe( '16px' );

		await phone.context().close();
	} );
}
