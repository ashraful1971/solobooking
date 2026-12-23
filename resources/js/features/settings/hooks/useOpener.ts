import { useRef } from '@wordpress/element';

/**
 * Returns focus to the control that opened a dialog. Radix only restores focus to its own
 * triggers, and these dialogs are opened from plain buttons and unmounted on close.
 */
export const useOpener = () => {
	const opener = useRef< HTMLElement | null >( null );
	return {
		remember: () => {
			// eslint-disable-next-line @wordpress/no-global-active-element -- the opener can be anywhere on the screen
			const active = document.activeElement;
			opener.current = active instanceof HTMLElement ? active : null;
		},
		restore: ( fallback?: HTMLElement | null ) => {
			const target = opener.current?.isConnected ? opener.current : fallback;
			opener.current = null;
			window.requestAnimationFrame( () => target?.focus() );
		},
		/**
		 * For Radix `onCloseAutoFocus`: leave focus to `restore`.
		 * @param event
		 */
		keep: ( event: Event ) => event.preventDefault(),
	};
};
