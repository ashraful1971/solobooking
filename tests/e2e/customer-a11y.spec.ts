import { test, expect } from './support/fixtures';
import {
	bookingForm,
	openBookingForm,
	serviceCard,
	stepHeading,
	submit,
	type Design,
	SERVICE_NAME,
} from './support/booking-form';
import { axeVisitor, bookCash, currentStep, seedMenu, toDetails } from './support/visitor';
import { uniqueEmail } from './support/run-id';
import { setDesign, setOption } from './support/wp';

test.afterEach( () => {
	setDesign( '' );
	setOption( 'accept_cash', '1' );
} );

for ( const design of [ 'coast', 'bloom', 'tempo' ] as Design[] ) {
	test( `${ design }: every step passes axe and moves focus to its heading`, async ( { customer } ) => {
		setDesign( design );
		seedMenu();
		const checked: string[] = [];
		const check = async () => {
			const step = ( await currentStep( customer ) ) as string;
			expect( await axeVisitor( customer ), `${ design } ${ step }` ).toEqual( [] );
			checked.push( step );
		};

		await openBookingForm( customer );
		await check();
		if ( design === 'tempo' ) {
			await bookingForm( customer ).getByRole( 'button', { name: /^Change/ } ).click();
			await expect( stepHeading( customer ) ).toBeFocused();
			await check();
		}
		await serviceCard( customer, SERVICE_NAME ).click();
		await expect( stepHeading( customer ) ).toBeFocused();
		await check();

		await toDetails( customer );
		await expect( stepHeading( customer ) ).toBeFocused();
		await check();

		await submit( customer );
		await expect( bookingForm( customer ).getByLabel( 'Full name' ) ).toBeFocused();
		await expect( bookingForm( customer ).getByLabel( 'Full name' ) ).toHaveAttribute( 'aria-invalid', 'true' );
		expect( await axeVisitor( customer ), `${ design } details errors` ).toEqual( [] );

		await bookCash( customer, uniqueEmail( `a11y-${ design }` ) );
		await expect( stepHeading( customer ) ).toBeFocused();
		await check();

		await bookingForm( customer ).getByRole( 'button', { name: 'Manage booking' } ).click();
		await expect( stepHeading( customer ) ).toHaveText( 'Your appointment' );
		await expect( stepHeading( customer ) ).toBeFocused();
		await check();
		await bookingForm( customer ).getByRole( 'button', { name: 'Cancel booking' } ).click();
		await expect( stepHeading( customer ) ).toHaveText( 'Cancel this booking?' );
		await expect( stepHeading( customer ) ).toBeFocused();
		expect( await axeVisitor( customer ), `${ design } cancel confirm` ).toEqual( [] );
		await bookingForm( customer ).getByRole( 'button', { name: 'Keep booking' } ).click();
		await expect( stepHeading( customer ) ).toHaveText( 'Your appointment' );
		await expect( stepHeading( customer ) ).toBeFocused();
		await bookingForm( customer ).getByRole( 'button', { name: 'Cancel booking' } ).click();
		await bookingForm( customer ).getByRole( 'button', { name: 'Yes, cancel booking' } ).click();
		await expect( stepHeading( customer ) ).toHaveText( 'Booking cancelled' );
		await expect( stepHeading( customer ) ).toBeFocused();
		expect( await axeVisitor( customer ), `${ design } cancelled` ).toEqual( [] );

		expect( checked ).toEqual(
			design === 'tempo'
				? [ 'time', 'services', 'time', 'details', 'success', 'manage' ]
				: [ 'services', 'time', 'details', 'success', 'manage' ],
		);
	} );

	test( `${ design }: the no-times and unavailable states pass axe`, async ( { customer } ) => {
		setDesign( design );
		setOption( 'accept_cash', '0' );
		await openBookingForm( customer );
		await expect( customer.getByText( 'Online booking is unavailable' ) ).toBeVisible();
		expect( await axeVisitor( customer ) ).toEqual( [] );
	} );

	test( `${ design }: reduced motion stops step animation`, async ( { customer } ) => {
		setDesign( design );
		const animation = () =>
			bookingForm( customer ).locator( '.view' ).evaluate( node => getComputedStyle( node ).animationName );

		await openBookingForm( customer );
		expect( await animation() ).not.toBe( 'none' );

		await customer.emulateMedia( { reducedMotion: 'reduce' } );
		await customer.reload();
		await openBookingForm( customer );
		expect( await animation() ).toBe( 'none' );
		const moving = await bookingForm( customer ).locator( '.app' ).evaluate( root =>
			[ root, ...root.querySelectorAll( '*' ) ].filter( node => {
				const style = getComputedStyle( node );
				return style.animationName !== 'none' || parseFloat( style.transitionDuration ) > 0;
			} ).length,
		);
		expect( moving ).toBe( 0 );
		await toDetails( customer );
		expect( await axeVisitor( customer ) ).toEqual( [] );
	} );
}

test( 'the form works from the keyboard alone', async ( { customer } ) => {
	setDesign( 'coast' );
	await openBookingForm( customer );
	const form = bookingForm( customer );
	const first = form.locator( '.days button[data-date]:not([disabled])' ).first();
	await first.focus();
	await customer.keyboard.press( 'Enter' );
	await expect( first ).toHaveAttribute( 'aria-pressed', 'true' );
	const time = form.locator( '.hours > .slots button.time' ).first();
	await time.focus();
	await customer.keyboard.press( 'Enter' );
	await expect( stepHeading( customer ) ).toBeFocused();
	await customer.keyboard.press( 'Tab' );
	const focused = await form.evaluate( host => host.shadowRoot?.activeElement?.tagName );
	expect( [ 'BUTTON', 'INPUT' ] ).toContain( focused );
	const ring = await form.evaluate( host => {
		const node = host.shadowRoot?.activeElement as HTMLElement;
		return getComputedStyle( node ).outlineStyle;
	} );
	expect( ring ).not.toBe( 'none' );
} );
