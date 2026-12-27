import AxeBuilder from '@axe-core/playwright';
import { test, expect, newCustomerPage } from './support/fixtures';
import { bookingForm, fillDetails, hasHorizontalScroll, openBookingForm, pickService, submit, type Design } from './support/booking-form';
import { uniqueEmail, uniqueName } from './support/run-id';
import { axeVisitor, toDetails } from './support/visitor';
import { run, setDesign } from './support/wp';

const SERVICES_URL = '/wp-admin/admin.php?page=solo-booking#/booking_types';

const QUESTIONS = [
	{ id: 'carsize1', type: 'select', label: 'Car size', required: true, options: [ 'Small', 'Medium', 'Large' ] },
	{ id: 'plate123', type: 'text', label: 'Licence plate', required: false, options: [] },
	{ id: 'notes123', type: 'textarea', label: 'Anything else?', required: false, options: [] },
	{ id: 'agree123', type: 'checkbox', label: 'I agree to the cancellation policy', required: true, options: [] },
];

/** A free service with all four question types. */
function seedQuestionService( name: string ): void {
	run( [
		'eval',
		`\\Techimium\\SoloBooking\\App\\Models\\BookingType::create( array( 'name' => ${ JSON.stringify( name ) }, 'price' => 0, 'duration' => 30, 'deposit_type' => 'fixed', 'deposit_amount' => 0, 'buffer_time' => 0, 'active' => 1, 'questions' => json_decode( ${ JSON.stringify( JSON.stringify( QUESTIONS ) ) }, true ) ) ); \\Techimium\\SoloBooking\\app( \\Techimium\\SoloBooking\\App\\Services\\Schedule\\SlotService::class )->flushCache();`,
	] );
}

test.afterEach( () => setDesign( '' ) );

test( 'the owner adds questions, a visitor answers them and the owner reads the answers', async ( { page, customer } ) => {
	const name = uniqueName( 'Car wash' );
	const email = uniqueEmail( 'questions' );

	await page.goto( SERVICES_URL );
	await page.getByRole( 'button', { name: 'New service' } ).first().click();
	const dialog = page.getByRole( 'dialog', { name: 'New service' } );
	await dialog.getByLabel( 'Service name' ).fill( name );
	await expect( dialog.getByText( 'Questions for clients' ) ).toBeVisible();

	await dialog.getByRole( 'button', { name: 'Add question' } ).click();
	const first = dialog.locator( 'li' ).nth( 0 );
	await expect( first.getByRole( 'textbox', { name: 'Question', exact: true } ) ).toBeFocused();
	await first.getByRole( 'textbox', { name: 'Question', exact: true } ).fill( 'Car size' );
	await first.getByLabel( 'Answer type' ).selectOption( 'select' );
	await first.getByRole( 'switch', { name: 'Required' } ).click();

	// A dropdown without options is caught before anything is sent.
	await dialog.getByRole( 'button', { name: 'Create service' } ).click();
	await expect( first.getByText( 'Add at least one option.' ) ).toBeVisible();
	await first.getByLabel( 'Options, one per line' ).fill( 'Small\nMedium\nLarge' );

	await dialog.getByRole( 'button', { name: 'Add question' } ).click();
	const second = dialog.locator( 'li' ).nth( 1 );
	await second.getByRole( 'textbox', { name: 'Question', exact: true } ).fill( 'Anything else?' );
	await second.getByLabel( 'Answer type' ).selectOption( 'textarea' );

	// Reordering with the keyboard keeps focus on the control that was used.
	await second.getByRole( 'button', { name: 'Move question 2 up' } ).focus();
	await page.keyboard.press( 'Enter' );
	await expect( dialog.locator( 'li' ).nth( 0 ).getByRole( 'textbox', { name: 'Question', exact: true } ) ).toHaveValue( 'Anything else?' );
	await expect( dialog.getByRole( 'button', { name: 'Move question 1 down' } ) ).toBeFocused();
	await page.keyboard.press( 'Enter' );
	await expect( dialog.locator( 'li' ).nth( 0 ).getByRole( 'textbox', { name: 'Question', exact: true } ) ).toHaveValue( 'Car size' );

	await dialog.getByRole( 'button', { name: 'Create service' } ).click();
	await expect( page.getByText( 'Service created' ).first() ).toBeVisible();

	await openBookingForm( customer );
	await pickService( customer, name );
	const form = bookingForm( customer );
	await form.locator( '.hours > .slots button.time' ).first().click();
	await expect( form.getByLabel( 'Car size' ) ).toBeVisible();
	await fillDetails( customer, { name: 'Question Visitor', phone: '5550111', email } );
	await form.getByLabel( /^Message/ ).fill( 'Gate code 4512' );

	await submit( customer );
	await expect( form.getByText( 'This field is required.' ) ).toBeVisible();
	await expect( form.getByLabel( 'Car size' ) ).toBeFocused();
	await expect( form.getByLabel( 'Car size' ) ).toHaveAttribute( 'aria-invalid', 'true' );

	await form.getByLabel( 'Car size' ).selectOption( 'Medium' );
	await form.getByLabel( /Anything else\?/ ).fill( 'Roof box' );
	await submit( customer );
	await expect( form.getByRole( 'heading', { name: 'You’re booked!' } ) ).toBeVisible();

	await page.goto( '/wp-admin/admin.php?page=solo-booking#/bookings' );
	await page.getByLabel( 'Search bookings' ).fill( 'Question Visitor' );
	await page.locator( '[data-booking]' ).first().click();
	const details = page.getByRole( 'dialog', { name: 'Booking details' } );
	await expect( details.getByText( 'Answers' ) ).toBeVisible();
	await expect( details ).toContainText( 'Car size' );
	await expect( details ).toContainText( 'Medium' );
	await expect( details ).toContainText( 'Roof box' );
	await expect( details ).toContainText( 'Gate code 4512' );
} );

for ( const design of [ 'coast', 'bloom', 'tempo' ] as Design[] ) {
	test( `the ${ design } details step shows every question type and passes axe`, async ( { customer } ) => {
		const name = uniqueName( `Questions ${ design }` );
		seedQuestionService( name );
		setDesign( design );

		await openBookingForm( customer );
		// Tempo opens on the first service's times; its Change button leads to the menu.
		const change = bookingForm( customer ).locator( '.choose-bar .change' );
		if ( await change.isVisible() ) {
			await change.click();
		}
		await toDetails( customer, name, 3 );
		const form = bookingForm( customer );

		await expect( form.getByLabel( 'Car size' ) ).toBeVisible();
		await expect( form.getByLabel( /Licence plate/ ) ).toBeVisible();
		await expect( form.getByText( 'Licence plate (optional)' ) ).toBeVisible();
		await expect( form.getByLabel( /Anything else\?/ ) ).toBeVisible();

		const agree = form.getByLabel( 'I agree to the cancellation policy' );
		await agree.focus();
		await customer.keyboard.press( 'Space' );
		await expect( agree ).toBeChecked();

		expect( await axeVisitor( customer ) ).toEqual( [] );
		expect( await hasHorizontalScroll( customer ) ).toBe( false );
	} );
}

test( 'questions fit a phone screen', async ( { browser } ) => {
	const name = uniqueName( 'Questions phone' );
	seedQuestionService( name );
	const phone = await newCustomerPage( browser, { viewport: { width: 390, height: 844 } } );

	await openBookingForm( phone );
	await toDetails( phone, name, 4 );
	const form = bookingForm( phone );
	const field = await form.getByLabel( 'Car size' ).boundingBox();
	const wrap = await form.locator( '.fields' ).boundingBox();

	expect( field && wrap && Math.round( field.width ) ).toBeGreaterThan( ( wrap?.width ?? 0 ) - 4 );
	expect( await hasHorizontalScroll( phone ) ).toBe( false );
	await phone.context().close();
} );

test( 'the service dialog with questions passes axe and fits 390', async ( { page } ) => {
	const name = uniqueName( 'Questions dialog' );
	seedQuestionService( name );

	for ( const width of [ 1366, 390 ] ) {
		await page.setViewportSize( { width, height: 844 } );
		await page.goto( SERVICES_URL );
		await page.getByLabel( 'Search services' ).fill( name );
		await page.locator( 'li' ).filter( { hasText: name } ).getByRole( 'button', { name: `More actions for ${ name }` } ).click();
		await page.getByRole( 'menuitem', { name: 'Edit service' } ).click();
		const dialog = page.getByRole( 'dialog', { name: 'Edit service' } );
		await expect( dialog.locator( 'li' ) ).toHaveCount( 4 );
		// The dialog fades in; contrast is judged on the settled frame.
		await page.evaluate( () => Promise.allSettled( document.getAnimations().map( animation => animation.finished ) ) );

		const result = await new AxeBuilder( { page } ).include( '#solo-booking-portal' ).analyze();
		expect(
			result.violations
				.filter( v => v.impact === 'serious' || v.impact === 'critical' )
				.map( v => `${ v.id }: ${ v.nodes.map( n => n.target.join( ' ' ) ).join( ', ' ) }` ),
		).toEqual( [] );
		const overflow = await dialog.evaluate( node => node.scrollWidth > node.clientWidth );
		expect( overflow, `dialog at ${ width }` ).toBe( false );
		await page.keyboard.press( 'Escape' );
	}
} );
