import FormField from '@/components/molecules/FormField';
import SectionHeader from '@/components/molecules/SectionHeader';
import SaveRow from '@/components/molecules/SaveRow';
import Avatar from '@/components/atoms/Avatar';
import Icon from '@/components/atoms/Icon';

interface ProfilePanelProps {
  settings: Record<string, string>;
  onChange: (key: string, val: string) => void;
  onSave: () => void;
  isLoading: boolean;
}

const TIMEZONE_OPTIONS = [
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Sao_Paulo', 'Europe/London', 'Europe/Paris', 'Europe/Berlin',
  'Asia/Dubai', 'Asia/Kolkata', 'Asia/Singapore', 'Asia/Tokyo',
  'Australia/Sydney', 'Pacific/Auckland',
];

const ProfilePanel = ({ settings, onChange, onSave, isLoading }: ProfilePanelProps) => {
  const name = settings.name ?? '';
  const businessName = settings.business_name ?? '';
  const email = settings.admin_email ?? '';
  const timezone = settings.timezone ?? '';
  const bio = settings.bio ?? '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <SectionHeader title="Your Profile" sub="How clients see you on the booking page" />

      <div className="sb-grid-2">
        <FormField label="Full Name">
          <input className="sb-input" value={name} onChange={e => onChange('name', e.target.value)} placeholder="Alex Morgan" />
        </FormField>
        <FormField label="Business Name">
          <input className="sb-input" value={businessName} onChange={e => onChange('business_name', e.target.value)} placeholder="Morgan Consulting" />
        </FormField>
        <FormField label="Email">
          <input className="sb-input" type="email" value={email} onChange={e => onChange('admin_email', e.target.value)} placeholder="you@example.com" />
        </FormField>
        <FormField label="Time Zone">
          <select className="sb-input" value={timezone} onChange={e => onChange('timezone', e.target.value)}>
            <option value="">Select timezone…</option>
            {TIMEZONE_OPTIONS.map(tz => (
              <option key={tz} value={tz}>{tz.replace('_', ' ')}</option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField label="Bio (shown on booking page)">
        <textarea className="sb-input" value={bio} onChange={e => onChange('bio', e.target.value)} placeholder="A short description for your clients…" style={{ height: 90 }} />
      </FormField>

      <div>
        <label style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--sb-muted)', display: 'block', marginBottom: 10 }}>
          Profile Photo
        </label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Avatar name={name || 'A'} size={52} />
          <button type="button" className="sb-btn sb-btn-ghost" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Icon name="upload" size={13} /> Upload Photo
          </button>
          <span style={{ fontSize: 12, color: 'var(--sb-subtle)' }}>JPG, PNG up to 2MB</span>
        </div>
      </div>

      <SaveRow onSave={onSave} isLoading={isLoading} />
    </div>
  );
};

export default ProfilePanel;
