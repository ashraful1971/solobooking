import { useReducedMotion } from '@/lib/motion';

// Below this width a screen's side panel sits under its list instead of next to it.
const STACKED = '(max-width: 1000px)';

/** Scrolls to a panel the owner just changed, but only where the panels are stacked. */
export const useScrollWhenStacked = () => {
	const reducedMotion = useReducedMotion();
	return ( element: Element | null, block: ScrollLogicalPosition ) => {
		if ( window.matchMedia( STACKED ).matches ) {
			element?.scrollIntoView( { block, behavior: reducedMotion ? 'auto' : 'smooth' } );
		}
	};
};
