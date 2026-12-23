import type { BookResult, DetailsFields, SlotRecord } from '../types';

/** What the form needs to show a card checkout again after a reload or a bank redirect. */
export interface SavedCheckout {
	serviceId: string;
	slot: SlotRecord;
	date: string;
	fields: DetailsFields;
	booking: BookResult;
}

const KEY = 'solo-booking-checkout';

// Storage can be blocked by the browser; the checkout then simply does not survive a reload.
export function saveCheckout( checkout: SavedCheckout ): void {
	try {
		window.sessionStorage.setItem( KEY, JSON.stringify( checkout ) );
	} catch {}
}

export function loadCheckout(): SavedCheckout | null {
	try {
		const saved = JSON.parse( window.sessionStorage.getItem( KEY ) ?? 'null' );
		return saved?.booking?.manage_token && saved.serviceId && saved.slot && saved.fields
			? saved
			: null;
	} catch {
		return null;
	}
}

export function clearCheckout(): void {
	try {
		window.sessionStorage.removeItem( KEY );
	} catch {}
}
