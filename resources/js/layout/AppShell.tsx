import { useEffect } from '@wordpress/element';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { MotionPreferenceContext } from '@/lib/motion';
import { PORTAL_ID } from '@/lib/portal';
import CoastalBackdrop from '@/components/atoms/CoastalBackdrop';
import { TooltipProvider } from '@/components/molecules/Tooltip';
import Toaster from '@/components/organisms/Toaster';
import { LayoutPreferencesProvider, useLayoutPreferences } from './preferences/context';
import { useWpMenuSync } from './useWpMenuSync';

const ROOT_ID = 'solo-booking';

/**
 * Mirrors preferences onto the app root and the overlay host, so CSS in both scopes can react.
 * @param reduceMotion
 * @param sectionIcons
 */
const useRootAttributes = ( reduceMotion: boolean, sectionIcons: boolean ) => {
	useEffect( () => {
		[ ROOT_ID, PORTAL_ID ].forEach( id => {
			const element = document.getElementById( id );
			if ( ! element ) {
				return;
			}
			if ( reduceMotion ) {
				element.dataset.sbMotion = 'reduce';
			} else {
				delete element.dataset.sbMotion;
			}
			if ( sectionIcons ) {
				delete element.dataset.sbIcons;
			} else {
				element.dataset.sbIcons = 'off';
			}
		} );
	}, [ reduceMotion, sectionIcons ] );
};

const Shell = ( { children }: { children: ReactNode } ) => {
	const { preferences } = useLayoutPreferences();
	const { pathname } = useLocation();
	useWpMenuSync( pathname );
	useRootAttributes( preferences.reduce_motion, preferences.section_icons );

	return (
		<MotionPreferenceContext.Provider value={ preferences.reduce_motion }>
			<CoastalBackdrop visible={ preferences.coastal } />
			<div className="sb-workspace">{ children }</div>
			<Toaster />
		</MotionPreferenceContext.Provider>
	);
};

// Reference: design-concepts/coast-v8 (#coast, .workspace).
const AppShell = ( { children }: { children: ReactNode } ) => (
	<LayoutPreferencesProvider>
		<TooltipProvider delayDuration={ 300 }>
			<Shell>{ children }</Shell>
		</TooltipProvider>
	</LayoutPreferencesProvider>
);

export default AppShell;
