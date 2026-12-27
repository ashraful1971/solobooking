/**
 * Money is integer cents on the wire (mirrors the PHP Support\Money / Pricing
 * helpers). Format only at the display edge; parse user input back to cents.
 */

import { __ } from '@wordpress/i18n';
import { formatCurrency } from './format';

let currency = '';

/** The admin's currency: the localized config until a settings save changes it. */
export function currentCurrency(): string {
	return currency || window.soloBooking?.currency || 'USD';
}

export function setCurrency( code: string ): void {
	currency = code.toUpperCase();
}

// Mirrors BookingTypeRequest::MAX_CENTS.
export const MAX_MONEY_CENTS = 100000000;

export function centsToDecimal( cents: number ): string {
	const sign = cents < 0 ? '-' : '';
	const abs = Math.abs( Math.round( cents || 0 ) );
	const whole = Math.floor( abs / 100 );
	const frac = String( abs % 100 ).padStart( 2, '0' );
	return `${ sign }${ whole }.${ frac }`;
}

export function decimalToCents( value: string | number ): number {
	const n = typeof value === 'number' ? value : parseFloat( value );
	return Number.isFinite( n ) ? Math.round( n * 100 ) : 0;
}

export function parseMoneyInput( text: string ): { cents?: number; error?: string } {
	const trimmed = text.trim();
	if ( trimmed === '' ) {
		return { cents: undefined };
	}
	if ( /^-\d*\.?\d+$/.test( trimmed ) ) {
		return { error: __( 'Enter an amount of 0 or more.', 'solo-booking' ) };
	}
	if ( /^\d*\.\d{3,}$/.test( trimmed ) ) {
		return { error: __( 'Use at most two decimal places.', 'solo-booking' ) };
	}
	const amount = /^\d*\.?\d+$/.test( trimmed ) ? Number( trimmed ) : NaN;
	if ( ! Number.isFinite( amount ) ) {
		return { error: __( 'Enter a valid amount, like 49.99.', 'solo-booking' ) };
	}
	if ( Math.abs( amount ) * 100 > MAX_MONEY_CENTS ) {
		return { error: __( 'That amount is too large.', 'solo-booking' ) };
	}
	return { cents: Math.round( amount * 100 ) };
}

/**
 * An amount as text. Pass the currency of the booking or payment it belongs to; without one it is
 * the currency the business charges in now.
 * @param cents
 * @param code
 */
export function formatMoney( cents: number, code: string = currentCurrency() ): string {
	return formatCurrency( cents, code );
}

/**
 * Deposit payable in cents — mirrors PHP Pricing::deposit so the customer-facing
 * preview always matches what the server actually charges.
 * @param priceCents
 * @param depositType
 * @param depositValue
 */
export function depositCents(
	priceCents: number,
	depositType: string | undefined,
	depositValue: number,
): number {
	if ( ! priceCents || priceCents <= 0 ) {
		return 0;
	}
	if ( depositType === 'percent' ) {
		const pct = Math.max( 0, Math.min( 100, depositValue || 0 ) );
		return Math.round( ( priceCents * pct ) / 100 );
	}
	if ( depositType === 'fixed' ) {
		return Math.max( 0, Math.min( depositValue || 0, priceCents ) );
	}
	return 0;
}

/**
 * What is still owed at the appointment once the deposit is paid; 0 for a free service.
 * @param priceCents
 * @param depositType
 * @param depositValue
 */
export function remainingCents(
	priceCents: number,
	depositType: string | undefined,
	depositValue: number,
): number {
	return Math.max( 0, priceCents ) - depositCents( priceCents, depositType, depositValue );
}
