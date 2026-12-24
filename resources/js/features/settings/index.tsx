import { __ } from '@wordpress/i18n';
import { Navigate, useLocation, useParams } from 'react-router';
import PageMark from '@/components/atoms/PageMark';
import { ErrorState } from '@/components/molecules/StateViews';
import PageLayout from '@/layout/PageLayout';
import { useSettings } from './api';
import SettingsSkeleton from './components/SettingsSkeleton';
import { legacyTabToPath, parseSettingsPath } from './lib/routes';
import SettingsScreen from './SettingsScreen';
import './settings.css';

const Settings = () => {
	const params = useParams();
	const location = useLocation();
	const settings = useSettings();
	const parsed = parseSettingsPath( params.section, params.part );

	if ( ! parsed ) {
		return <Navigate replace to={ legacyTabToPath( location.search ) } />;
	}
	if ( settings.data ) {
		return (
			<SettingsScreen section={ parsed.section } part={ parsed.part } snapshot={ settings.data } />
		);
	}
	return (
		<PageLayout
			title={ __( 'Settings', 'solo-booking' ) }
			tile={ <PageMark name="settings" /> }
			summary={ __( 'Manage your business and booking preferences.', 'solo-booking' ) }
		>
			<div className="sb-page">
				{ settings.isError ? (
					<ErrorState
						title={ __( "Couldn't load your settings", 'solo-booking' ) }
						message={ settings.error.message }
						onRetry={ () => void settings.refetch() }
					/>
				) : (
					<SettingsSkeleton />
				) }
			</div>
		</PageLayout>
	);
};

export default Settings;
