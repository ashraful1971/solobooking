import FormField from '@/components/molecules/FormField';
import SectionHeader from '@/components/molecules/SectionHeader';
import SaveRow from '@/components/molecules/SaveRow';
import Toggle from '@/components/atoms/Toggle';

interface NotificationsPanelProps {
  settings: Record<string, string>;
  onChange: (key: string, val: string) => void;
  onSave: () => void;
  isLoading: boolean;
}

const NotificationsPanel = ({ settings, onChange, onSave, isLoading }: NotificationsPanelProps) => {
  const emailClient = settings.notif_new_booking !== 'false';
  const replyTo = settings.reply_to_email ?? '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <SectionHeader title="Notifications" sub="Emails sent when a booking is made" />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', background: 'var(--sb-bg)', borderRadius: 12 }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 2 }}>Email the client on booking</div>
          <div style={{ fontSize: 12.5, color: 'var(--sb-muted)' }}>Send a confirmation email when a client books (you are always notified)</div>
        </div>
        <Toggle value={emailClient} onChange={v => onChange('notif_new_booking', String(v))} />
      </div>

      <FormField label="Reply-to email" hint="Where client replies go (defaults to your admin email).">
        <input className="sb-input" type="email" value={replyTo} onChange={e => onChange('reply_to_email', e.target.value)} placeholder="you@example.com" />
      </FormField>

      <SaveRow onSave={onSave} isLoading={isLoading} />
    </div>
  );
};

export default NotificationsPanel;
