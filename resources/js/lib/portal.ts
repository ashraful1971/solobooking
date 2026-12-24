/** Overlays (dialogs, drawers, menus, tooltips) render here, inside the design-system scope. */
export const PORTAL_ID = 'solo-booking-portal';

export const portalContainer = (): HTMLElement | undefined =>
	typeof document === 'undefined'
		? undefined
		: document.getElementById( PORTAL_ID ) ?? document.body;
