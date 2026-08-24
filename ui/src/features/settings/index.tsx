import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { toast } from '@/components/ui/use-toast';
import useFetchOption from '@/hooks/useFetchOption';
import Skeleton from '@/components/atoms/Skeleton';
import ProfilePanel from './panels/ProfilePanel';
import AvailabilityPanel from './panels/AvailabilityPanel';
import PaymentsPanel from './panels/PaymentsPanel';
import NotificationsPanel from './panels/NotificationsPanel';
import BookingFormPanel from './panels/BookingFormPanel';
import Icon from '@/components/atoms/Icon';
import type { IconName } from '@/components/atoms/Icon';

type TabKey = 'profile' | 'availability' | 'payments' | 'notifications' | 'booking-form';

interface Tab {
  key: TabKey;
  label: string;
  icon: IconName;
}

const getTabs = (): Tab[] => [
  { key: 'profile',       label: __('Profile', 'solo-booking'),       icon: 'users'    },
  { key: 'availability',  label: __('Availability', 'solo-booking'),  icon: 'calendar' },
  { key: 'payments',      label: __('Payments', 'solo-booking'),      icon: 'card'     },
  { key: 'notifications', label: __('Notifications', 'solo-booking'), icon: 'bell'     },
  { key: 'booking-form',  label: __('Booking Form', 'solo-booking'),  icon: 'list'     },
];

const SettingsPanelSkeleton = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
    <div>
      <Skeleton width={90} height={11} style={{ marginBottom: 20 }} />
      <div className="sb-grid-2" style={{ gap: 14 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Skeleton width={52} height={10} />
          <Skeleton width="100%" height={38} radius={8} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Skeleton width={64} height={10} />
          <Skeleton width="100%" height={38} radius={8} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Skeleton width={44} height={10} />
          <Skeleton width="100%" height={38} radius={8} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Skeleton width={58} height={10} />
          <Skeleton width="100%" height={38} radius={8} />
        </div>
      </div>
    </div>
    <div style={{ borderTop: '1px solid var(--sb-border)', paddingTop: 24 }}>
      <Skeleton width={80} height={11} style={{ marginBottom: 16 }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <Skeleton width={60} height={10} />
        <Skeleton width="100%" height={80} radius={8} />
      </div>
    </div>
    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
      <Skeleton width={100} height={36} radius={9} />
    </div>
  </div>
);

const Settings = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('profile');
  const { settings: fetchedSettings, isLoading: fetchLoading, error: fetchError, hasStripeSecret, invalidateState } = useFetchOption();
  const [localSettings, setLocalSettings] = useState<Record<string, unknown>>({});
  const [isSaving, setIsSaving] = useState(false);

  const mergedSettings = { ...fetchedSettings, ...localSettings } as Record<string, string>;

  const handleChange = (key: string, val: unknown) => {
    setLocalSettings(prev => ({ ...prev, [key]: val }));
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      const res = await fetch(`${soloBooking.rest_url}solo-booking/v1/options`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': soloBooking.nonce },
        body: JSON.stringify(mergedSettings),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result?.message ?? __('Save failed', 'solo-booking'));
      toast({ title: __('Saved', 'solo-booking'), description: result?.message ?? __('Settings updated.', 'solo-booking') });
    } catch (err) {
      const msg = err instanceof Error ? err.message : __('Something went wrong', 'solo-booking');
      toast({ variant: 'destructive', title: __('Error', 'solo-booking'), description: msg });
    } finally {
      setIsSaving(false);
    }
  };

  const panelProps = { settings: mergedSettings, onChange: handleChange, onSave: handleSave, isLoading: isSaving };

  return (
    <div className="sb-page">
      {/* Page header */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontSize: 12, color: 'var(--sb-muted)', marginBottom: 4, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          {__('Configure', 'solo-booking')}
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em', margin: 0 }}>{__('Settings', 'solo-booking')}</h1>
      </div>

      <div className="sb-grid-settings">
        {/* Left nav */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {getTabs().map(tab => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                style={{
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
                }}
              >
                <Icon
                  name={tab.icon}
                  size={15}
                  stroke={isActive ? 'var(--sb-accent)' : 'currentColor'}
                />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right panel — white card */}
        <div style={{
          background: 'var(--sb-card)',
          borderRadius: 'var(--sb-radius)',
          boxShadow: 'var(--sb-shadow-sm)',
          border: '1px solid var(--sb-border)',
          padding: '26px 28px',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}>
          {fetchLoading ? (
            <SettingsPanelSkeleton />
          ) : fetchError ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#c0392b' }}>{__("Couldn't load your settings", 'solo-booking')}</div>
              <div style={{ fontSize: 13, color: 'var(--sb-muted)' }}>{fetchError}</div>
              <button type="button" className="sb-btn sb-btn-primary" onClick={invalidateState}>{__('Retry', 'solo-booking')}</button>
            </div>
          ) : (
            <div key={activeTab} className="sb-tab-enter">
              {activeTab === 'profile'       && <ProfilePanel       {...panelProps} />}
              {activeTab === 'availability'  && <AvailabilityPanel  {...panelProps} />}
              {activeTab === 'payments'      && <PaymentsPanel      {...panelProps} hasStripeSecret={hasStripeSecret} />}
              {activeTab === 'notifications' && <NotificationsPanel {...panelProps} />}
              {activeTab === 'booking-form'  && <BookingFormPanel   {...panelProps} />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
