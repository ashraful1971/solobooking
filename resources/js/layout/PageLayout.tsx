import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import PageHeader from '@/components/organisms/PageHeader';
import LayoutPreferencesMenu, {
	type PreferenceRow,
} from '@/components/organisms/LayoutPreferencesMenu';
import { useLayoutPreferences } from './preferences/context';
import type { LayoutPreferences, PreferenceKey } from './preferences/merge';

const ROWS: Record< 'dashboard' | 'page', PreferenceKey[] > = {
	dashboard: [ 'statistics', 'coastal', 'section_icons', 'reduce_motion' ],
	page: [ 'coastal', 'reduce_motion' ],
};

const labels = (): Record< PreferenceKey, string > => ( {
	statistics: __( 'Booking statistics', 'solo-booking' ),
	coastal: __( 'Coastal background', 'solo-booking' ),
	section_icons: __( 'Section icons', 'solo-booking' ),
	reduce_motion: __( 'Reduce motion', 'solo-booking' ),
} );

const rowsFor = (
	keys: PreferenceKey[],
	preferences: LayoutPreferences,
): PreferenceRow< PreferenceKey >[] => {
	const text = labels();
	return keys.map( key => ( { key, label: text[ key ], checked: preferences[ key ] } ) );
};

interface PageLayoutProps {
	title: string;
	tile: ReactNode;
	summary?: ReactNode;
	actions?: ReactNode;
	preferenceRows?: 'dashboard' | 'page';
	children: ReactNode;
}

/**
 * A screen: V8 header with the connected layout preferences menu, then the screen body.
 * @param root0
 * @param root0.title
 * @param root0.tile
 * @param root0.summary
 * @param root0.actions
 * @param root0.preferenceRows
 * @param root0.children
 */
const PageLayout = ( {
	title,
	tile,
	summary,
	actions,
	preferenceRows = 'page',
	children,
}: PageLayoutProps ) => {
	const { preferences, setPreference } = useLayoutPreferences();
	const menuTitle =
		preferenceRows === 'dashboard'
			? __( 'Dashboard layout', 'solo-booking' )
			: __( 'Page layout', 'solo-booking' );

	return (
		<>
			<PageHeader
				title={ title }
				tile={ tile }
				summary={ summary }
				actions={ actions }
				tools={
					<LayoutPreferencesMenu
						title={ menuTitle }
						rows={ rowsFor( ROWS[ preferenceRows ], preferences ) }
						onChange={ setPreference }
					/>
				}
			/>
			{ children }
		</>
	);
};

export default PageLayout;
