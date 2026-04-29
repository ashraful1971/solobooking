// TODO: Wire up API — add booking form options to the options POST endpoint
// Keys: form_phone, form_company, form_notes, form_referral, success_message, booking_redirect_url

import FormField from '@/components/molecules/FormField';
import SectionHeader from '@/components/molecules/SectionHeader';
import SaveRow from '@/components/molecules/SaveRow';
import Toggle from '@/components/atoms/Toggle';

interface BookingFormPanelProps {
  settings: Record<string, string>;
  onChange: (key: string, val: string) => void;
  onSave: () => void;
  isLoading: boolean;
}

interface FormFieldConfig {
  key: string;
  label: string;
  desc: string;
}

const FORM_FIELDS: FormFieldConfig[] = [
  { key: 'form_phone',    label: 'Phone Number',           desc: 'Optional — client phone for reminders'     },
  { key: 'form_company',  label: 'Company / Organization', desc: 'Optional — useful for B2B bookings'        },
  { key: 'form_notes',    label: 'Message / Notes',        desc: 'Optional — let clients share context'      },
  { key: 'form_referral', label: 'How did you find me?',   desc: 'Optional — track your marketing channels'  },
];

const BookingFormPanel = ({ settings, onChange, onSave, isLoading }: BookingFormPanelProps) => {
  const successMessage = settings.success_message ?? 'Thank you! Your session is confirmed. You\'ll receive a calendar invite shortly.';
  const redirectUrl = settings.booking_redirect_url ?? '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <SectionHeader title="Booking Form" sub="Customize what information you collect from clients" />

      {/* Field toggles */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {FORM_FIELDS.map(field => (
          <div key={field.key} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px', background: 'var(--sb-bg)', borderRadius: 10, border: '1px solid var(--sb-border)' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 500, fontSize: 13.5, marginBottom: 2 }}>{field.label}</div>
              <div style={{ fontSize: 12, color: 'var(--sb-muted)' }}>{field.desc}</div>
            </div>
            <Toggle
              value={settings[field.key] !== 'false'}
              onChange={v => onChange(field.key, String(v))}
              small
            />
          </div>
        ))}
      </div>

      {/* Success message */}
      <FormField label="Success message shown after booking" hint="Displayed to the client once their booking is confirmed.">
        <textarea
          className="sb-input"
          value={successMessage}
          onChange={e => onChange('success_message', e.target.value)}
          style={{ height: 90 }}
        />
      </FormField>

      {/* Redirect URL */}
      <FormField label="Redirect URL after booking" hint="Leave blank to show the success message instead.">
        <input
          className="sb-input"
          placeholder="https://yoursite.com/thank-you"
          value={redirectUrl}
          onChange={e => onChange('booking_redirect_url', e.target.value)}
        />
      </FormField>

      <SaveRow onSave={onSave} isLoading={isLoading} />
    </div>
  );
};

export default BookingFormPanel;
