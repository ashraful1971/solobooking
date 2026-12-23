import { useEffect, useRef } from '@wordpress/element';

const dialogOpen = () =>
	Boolean( document.querySelector( '[role="dialog"], [role="alertdialog"]' ) );

const isTyping = ( target: EventTarget | null ) =>
	target instanceof HTMLElement &&
	( target.isContentEditable || Boolean( target.closest( 'input, textarea, select' ) ) );

/**
 * `/` focuses the settings search; Ctrl/Cmd+S saves. Both stay quiet while a dialog is open
 * (Ctrl/Cmd+S still blocks the browser's save dialog).
 * Reference: design-concepts/coast-v8/settings.js (document keydown).
 * @param handlers
 * @param handlers.onSearch
 * @param handlers.onSave
 */
export const useSettingsShortcuts = ( handlers: { onSearch: () => void; onSave: () => void } ) => {
	const latest = useRef( handlers );
	latest.current = handlers;

	useEffect( () => {
		const onKeyDown = ( event: KeyboardEvent ) => {
			const save = ( event.ctrlKey || event.metaKey ) && event.key.toLowerCase() === 's';
			if ( save ) {
				// Never let the browser's "Save page" dialog open, even behind one of ours.
				event.preventDefault();
			}
			if ( dialogOpen() ) {
				return;
			}
			if (
				event.key === '/' &&
				! event.ctrlKey &&
				! event.metaKey &&
				! event.altKey &&
				! isTyping( event.target )
			) {
				event.preventDefault();
				latest.current.onSearch();
			} else if ( save ) {
				latest.current.onSave();
			}
		};
		document.addEventListener( 'keydown', onKeyDown );
		return () => document.removeEventListener( 'keydown', onKeyDown );
	}, [] );
};
