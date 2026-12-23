import { useMemo } from '@wordpress/element';

/**
 * Returns focus to the control that opened a dialog. Radix only restores focus to its own
 * triggers, and our dialogs are opened from plain buttons.
 */
export const useOpener = () =>
	useMemo( () => {
		let opener: HTMLElement | null = null;
		const connected = () => ( opener?.isConnected ? opener : null );
		return {
			/**
			 * Call before the dialog takes focus.
			 * @param element the control to return to; the focused one when left out
			 */
			remember: ( element?: HTMLElement | null ) => {
				// eslint-disable-next-line @wordpress/no-global-active-element -- the opener can be anywhere on the screen
				const active = document.activeElement;
				opener = element ?? ( active instanceof HTMLElement ? active : null );
			},
			/** The remembered control, while it is still on the page. */
			connected,
			/**
			 * For dialogs that unmount on close: focuses the opener once they are gone.
			 * @param fallback
			 */
			restore: ( fallback?: HTMLElement | null ) => {
				const target = connected() ?? fallback;
				opener = null;
				window.requestAnimationFrame( () => target?.focus() );
			},
			/**
			 * For Radix `onCloseAutoFocus`: leave focus to `restore`.
			 * @param event
			 */
			keep: ( event: Event ) => event.preventDefault(),
		};
	}, [] );
