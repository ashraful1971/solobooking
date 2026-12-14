import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { useSearchParams } from 'react-router';
import { ErrorState } from '@/components/molecules/StateViews';
import Skeleton from '@/components/atoms/Skeleton';
import ProfilePanel from './panels/ProfilePanel';
import AvailabilityPanel from './panels/AvailabilityPanel';
import PaymentsPanel from './panels/PaymentsPanel';
import NotificationsPanel from './panels/NotificationsPanel';
import BookingFormPanel from './panels/BookingFormPanel';
import Icon from '@/components/atoms/Icon';
import type { IconName } from '@/components/atoms/Icon';
import type { Settings as SettingsMap } from '@/types/api';
import { useSaveSettings, useSettings } from './api';

type TabKey = 'profile' | 'availability' | 'payments' | 'notifications' | 'booking-form';

interface Tab {
	key: TabKey;
	label: string;
	icon: IconName;
}

const getTabs = (): Tab[] => [
	{ key: 'profile', label: __( 'Profile', 'solo-booking' ), icon: 'users' },
	{ key: 'availability', label: __( 'Availability', 'solo-booking' ), icon: 'calendar' },
	{ key: 'payments', label: __( 'Payments', 'solo-booking' ), icon: 'card' },
	{ key: 'notifications', label: __( 'Notifications', 'solo-booking' ), icon: 'bell' },
	{ key: 'booking-form', label: __( 'Booking Form', 'solo-booking' ), icon: 'list' },
];

const SettingsPanelSkeleton = () => (
	<div style={ { display: 'flex', flexDirection: 'column', gap: 24 } }>
		<div>
			<Skeleton width={ 90 } height={ 11 } style={ { marginBottom: 20 } } />
			<div className="sb-grid-2" style={ { gap: 14 } }>
				<div style={ { display: 'flex', flexDirection: 'column', gap: 6 } }>
					<Skeleton width={ 52 } height={ 10 } />
					<Skeleton width="100%" height={ 38 } radius={ 8 } />
				</div>
				<div style={ { display: 'flex', flexDirection: 'column', gap: 6 } }>
					<Skeleton width={ 64 } height={ 10 } />
					<Skeleton width="100%" height={ 38 } radius={ 8 } />
				</div>
				<div style={ { display: 'flex', flexDirection: 'column', gap: 6 } }>
					<Skeleton width={ 44 } height={ 10 } />
					<Skeleton width="100%" height={ 38 } radius={ 8 } />
				</div>
				<div style={ { display: 'flex', flexDirection: 'column', gap: 6 } }>
					<Skeleton width={ 58 } height={ 10 } />
					<Skeleton width="100%" height={ 38 } radius={ 8 } />
				</div>
			</div>
		</div>
		<div style={ { borderTop: '1px solid var(--sb-border)', paddingTop: 24 } }>
			<Skeleton width={ 80 } height={ 11 } style={ { marginBottom: 16 } } />
			<div style={ { display: 'flex', flexDirection: 'column', gap: 6 } }>
				<Skeleton width={ 60 } height={ 10 } />
				<Skeleton width="100%" height={ 80 } radius={ 8 } />
			</div>
		</div>
		<div style={ { display: 'flex', justifyContent: 'flex-end' } }>
			<Skeleton width={ 100 } height={ 36 } radius={ 9 } />
		</div>
	</div>
);

const Settings = () => {
	const [ searchParams ] = useSearchParams();
	const [ activeTab, setActiveTab ] = useState< TabKey >( () => {
		const requested = searchParams.get( 'tab' );
		return getTabs().find( tab => tab.key === requested )?.key ?? 'profile';
	} );
	const { data, isPending, isError, error, refetch } = useSettings();
	const save = useSaveSettings();
	const [ draft, setDraft ] = useState< SettingsMap >( {} );

	const mergedSettings: SettingsMap = { ...data?.settings, ...draft };

	const panelProps = {
		settings: mergedSettings,
		onChange: ( key: string, value: string ) => setDraft( prev => ( { ...prev, [ key ]: value } ) ),
		onSave: () => save.mutate( mergedSettings, { onSuccess: () => setDraft( {} ) } ),
		isLoading: save.isPending,
	};

	const renderPanel = () => {
		if ( isPending ) {
			return <SettingsPanelSkeleton />;
		}
		if ( isError ) {
			return <ErrorState message={ error.message } onRetry={ refetch } />;
		}
		return (
			<div key={ activeTab } className="sb-tab-enter">
				{ activeTab === 'profile' && <ProfilePanel { ...panelProps } /> }
				{ activeTab === 'availability' && <AvailabilityPanel { ...panelProps } /> }
				{ activeTab === 'payments' && (
					<PaymentsPanel
						{ ...panelProps }
						hasStripeSecret={ data.hasStripeSecret }
						hasStripeWebhookSecret={ data.hasStripeWebhookSecret }
						paymentsBlocked={ data.paymentsBlocked }
					/>
				) }
				{ activeTab === 'notifications' && <NotificationsPanel { ...panelProps } /> }
				{ activeTab === 'booking-form' && <BookingFormPanel { ...panelProps } /> }
			</div>
		);
	};

	return (
		<div className="sb-page">
			{ /* Page header */ }
			<div style={ { marginBottom: 28 } }>
				<div
					style={ {
						fontSize: 12,
						color: 'var(--sb-muted)',
						marginBottom: 4,
						fontWeight: 500,
						textTransform: 'uppercase',
						letterSpacing: '0.04em',
					} }
				>
					{ __( 'Configure', 'solo-booking' ) }
				</div>
				<h1 style={ { fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em', margin: 0 } }>
					{ __( 'Settings', 'solo-booking' ) }
				</h1>
			</div>

			<div className="sb-grid-settings">
				{ /* Left nav */ }
				<div style={ { display: 'flex', flexDirection: 'column', gap: 2 } }>
					{ getTabs().map( tab => {
						const isActive = activeTab === tab.key;
						return (
							<button
								key={ tab.key }
								type="button"
								onClick={ () => setActiveTab( tab.key ) }
								style={ {
									display: 'flex',
									alignItems: 'center',
									gap: 10,
									fontSize: 13.5,
									fontWeight: 500,
									padding: '10px 14px',
									borderRadius: 9,
									border: 'none',
									textAlign: 'left',
									background: isActive ? 'var(--sb-card)' : 'transparent',
									color: isActive ? 'var(--sb-text)' : 'var(--sb-muted)',
									boxShadow: isActive ? 'var(--sb-shadow-sm)' : 'none',
									cursor: 'pointer',
									fontFamily: 'inherit',
									transition: 'all 0.15s',
								} }
							>
								<Icon
									name={ tab.icon }
									size={ 15 }
									stroke={ isActive ? 'var(--sb-accent)' : 'currentColor' }
								/>
								{ tab.label }
							</button>
						);
					} ) }
				</div>

				{ /* Right panel — white card */ }
				<div
					style={ {
						background: 'var(--sb-card)',
						borderRadius: 'var(--sb-radius)',
						boxShadow: 'var(--sb-shadow-sm)',
						border: '1px solid var(--sb-border)',
						padding: '26px 28px',
						display: 'flex',
						flexDirection: 'column',
						gap: 24,
					} }
				>
					{ renderPanel() }
				</div>
			</div>
		</div>
	);
};

export default Settings;
