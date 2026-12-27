import { useEffect, useState } from '@wordpress/element';
import type { SectionId } from '../registry';
import { fieldId } from '../types';

interface FocusRequest {
	section: SectionId;
	part?: string;
	target?: string;
}

const PHONE = '(max-width: 760px)';

const targetElement = ( target: string ): HTMLElement | null =>
	document.getElementById( target ) ??
	document.getElementById( fieldId( target ) ) ??
	( target === 'availability'
		? document.querySelector< HTMLElement >( '.sb-settings-tabs [aria-pressed="true"]' )
		: null );

/**
 * Restarts the V8 "guide" highlight on the setting's row.
 * @param element
 */
const highlight = ( element: HTMLElement ) => {
	const row = element.closest< HTMLElement >( '.sb-settings-target' );
	if ( ! row ) {
		return;
	}
	row.classList.remove( 'is-found' );
	void row.offsetWidth;
	row.classList.add( 'is-found' );
	window.setTimeout( () => row.classList.remove( 'is-found' ), 1500 );
};

/**
 * Moves focus to a setting (or the section heading) once the router shows it.
 * @param section the section on screen
 * @param part    the part of it on screen
 */
export const useSettingFocus = ( section: SectionId, part?: string ) => {
	const [ focusRequest, setFocusRequest ] = useState< FocusRequest | null >( null );

	// After navigating: focus the setting (or the section heading), like V8 navigate().
	useEffect( () => {
		// Wait until the router shows the requested section.
		if (
			! focusRequest ||
			focusRequest.section !== section ||
			( focusRequest.part ?? '' ) !== ( part ?? '' )
		) {
			return;
		}
		const target = focusRequest.target ? targetElement( focusRequest.target ) : null;
		const node = target ?? document.getElementById( 'sb-settings-heading' );
		node?.focus( { preventScroll: true } );
		if ( target ) {
			target.scrollIntoView( { block: 'nearest' } );
			highlight( target );
		} else {
			const editor = document.getElementById( 'sb-settings-editor' );
			if (
				editor &&
				( editor.getBoundingClientRect().top < 60 || window.matchMedia( PHONE ).matches )
			) {
				editor.scrollIntoView( { block: 'start' } );
			}
		}
		setFocusRequest( null );
	}, [ focusRequest, section, part ] );

	return setFocusRequest;
};
