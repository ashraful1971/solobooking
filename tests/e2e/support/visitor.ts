import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { dayAhead } from './dates';
import { bookingForm, fillDetails, pickDayAndFirstSlot, pickService, stepHeading, submit, SERVICE_NAME } from './booking-form';
import { uniqueName } from './run-id';
import { seedService } from './wp';

/** Waits for the form's running animations; document.getAnimations() does not see into its shadow root. */
export async function settleForm( page: Page ): Promise< void > {
	await page
		.locator( '#solo-booking' )
		.evaluate( host => Promise.allSettled( ( host.shadowRoot?.getAnimations() ?? [] ).map( animation => animation.finished ) ) );
}

/** axe violations inside the visitor form (its shadow root is opened by the fixtures). */
export async function axeVisitor( page: Page ): Promise< string[] > {
	// Step transitions fade in; contrast is judged on the settled frame.
	await settleForm( page );
	const result = await new AxeBuilder( { page } ).include( '#solo-booking' ).analyze();
	return result.violations.map( v => `${ v.id }: ${ v.nodes.map( n => n.target.join( ' ' ) ).join( ', ' ) }` );
}

export const currentStep = ( page: Page ) => bookingForm( page ).locator( '.app' ).getAttribute( 'data-step' );

/** Three more services (paid, free, deposit) so every design shows its service menu. */
export function seedMenu( name: ( label: string ) => string = uniqueName ): string[] {
	const names = [ name( 'Strategy session' ), name( 'Discovery call' ), name( 'Portfolio review' ) ];
	seedService( { name: names[ 0 ], price: 12000, duration: 60 } );
	seedService( { name: names[ 1 ], price: 0, duration: 30 } );
	seedService( { name: names[ 2 ], price: 9000, duration: 45, deposit: 2000 } );
	return names;
}

/** From the open form to the details step of the fixture service. */
export async function toDetails( page: Page, service = SERVICE_NAME, days = 2 ): Promise< string > {
	await pickService( page, service );
	return pickDayAndFirstSlot( page, dayAhead( days ) );
}

export async function bookCash( page: Page, email: string ): Promise< void > {
	await fillDetails( page, { name: 'E2E Visitor', phone: '5550199', email } );
	await submit( page );
	await expect( stepHeading( page ) ).toHaveText( 'You’re booked!' );
}
