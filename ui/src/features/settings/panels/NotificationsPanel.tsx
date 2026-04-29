// TODO: Wire up API — add notification options to the options POST endpoint
// Keys: notif_new_booking, notif_sms, reminder_hours, reply_to_email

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

const REMINDER_OPTIONS = [1, 2, 12, 24, 48];

const NotificationsPanel = ({ settings, onChange, onSave, isLoading }: NotificationsPanelProps) => {
  const notifNewBooking = settings.notif_new_booking !== 'false';
  const notifSms = settings.notif_sms === 'true';
  const reminderHours = Number(settings.reminder_hours ?? 24);
  const replyTo = settings.reply_to_email ?? '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <SectionHeader title="Notifications" sub="Control what emails and alerts are sent" />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[
          { key: 'notif_new_booking', label: 'New booking confirmed', desc: 'Receive an email when a client books', value: notifNewBooking },
          { key: 'notif_sms',         label: 'SMS reminders',         desc: 'Send SMS reminders to clients (requires Twilio)', value: notifSms },
        ].map(item => (
          <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', background: 'var(--sb-bg)', borderRadius: 12 }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 2 }}>{item.label}</div>
              <div style={{ fontSize: 12.5, color: 'var(--sb-muted)' }}>{item.desc}</div>
            </div>
            <Toggle value={item.value} onChange={v => onChange(item.key, String(v))} />
          </div>
        ))}
      </div>

      <div>
        <label style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--sb-muted)', display: 'block', marginBottom: 10 }}>
          Reminder sent to client before session
        </label>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {REMINDER_OPTIONS.map(v => (
            <button
              key={v}
              type="button"
              onClick={() => onChange('reminder_hours', String(v))}
              style={{
                fontSize: 13,
                fontWeight: 500,
                padding: '7px 14px',
                borderRadius: 8,
                border: reminderHours === v ? '2px solid var(--sb-accent)' : '1px solid var(--sb-border)',
                background: reminderHours === v ? 'var(--sb-accent-light)' : 'var(--sb-bg)',
                color: reminderHours === v ? 'var(--sb-accent-dark)' : 'var(--sb-muted)',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {v}h
            </button>
          ))}
        </div>
        <div style={{ fontSize: 12, color: 'var(--sb-muted)', marginTop: 7 }}>
          Automatic reminder email sent this many hours before the session.
        </div>
      </div>

      <FormField label="Reply-to Email">
        <input className="sb-input" type="email" value={replyTo} onChange={e => onChange('reply_to_email', e.target.value)} placeholder="you@example.com" />
      </FormField>

      <SaveRow onSave={onSave} isLoading={isLoading} />
    </div>
  );
};

export default NotificationsPanel;
