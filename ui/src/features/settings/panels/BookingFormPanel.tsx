import FormField from '@/components/molecules/FormField';
import SectionHeader from '@/components/molecules/SectionHeader';
import SaveRow from '@/components/molecules/SaveRow';

interface BookingFormPanelProps {
  settings: Record<string, string>;
  onChange: (key: string, val: string) => void;
  onSave: () => void;
  isLoading: boolean;
}

const DEFAULT_SUCCESS = 'Thank you! Your booking is confirmed.';

const BookingFormPanel = ({ settings, onChange, onSave, isLoading }: BookingFormPanelProps) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <SectionHeader title="Booking Form" sub="What clients see after they book" />

      <FormField label="Success message" hint="Shown after a booking that doesn't redirect.">
        <textarea
          className="sb-input"
          value={settings.success_message ?? DEFAULT_SUCCESS}
          onChange={e => onChange('success_message', e.target.value)}
          style={{ height: 90 }}
        />
      </FormField>

      <FormField label="Redirect URL after booking" hint="Send clients to this page after booking (must be on your site). Leave blank to show the message above.">
        <input
          className="sb-input"
          placeholder="https://yoursite.com/thank-you"
          value={settings.redirect_url ?? ''}
          onChange={e => onChange('redirect_url', e.target.value)}
        />
      </FormField>

      <SaveRow onSave={onSave} isLoading={isLoading} />
    </div>
  );
};

export default BookingFormPanel;
