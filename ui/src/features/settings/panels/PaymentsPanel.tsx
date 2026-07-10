import SectionHeader from '@/components/molecules/SectionHeader';
import FormField from '@/components/molecules/FormField';
import SaveRow from '@/components/molecules/SaveRow';

interface PaymentsPanelProps {
  settings: Record<string, string>;
  onChange: (key: string, val: string) => void;
  onSave: () => void;
  isLoading: boolean;
  hasStripeSecret?: boolean;
}

// Value is the ISO code Stripe expects; label is what the owner sees.
const CURRENCIES = [
  { code: 'USD', label: 'USD — US Dollar ($)' },
  { code: 'EUR', label: 'EUR — Euro (€)' },
  { code: 'GBP', label: 'GBP — British Pound (£)' },
  { code: 'AUD', label: 'AUD — Australian Dollar (A$)' },
  { code: 'CAD', label: 'CAD — Canadian Dollar (C$)' },
  { code: 'CHF', label: 'CHF — Swiss Franc (CHF)' },
  { code: 'INR', label: 'INR — Indian Rupee (₹)' },
];

const PaymentsPanel = ({ settings, onChange, onSave, isLoading, hasStripeSecret = false }: PaymentsPanelProps) => {
  // The secret is write-only (never echoed back); the server sends a boolean.
  const stripeConnected = !!settings.stripe_publishable_key && (hasStripeSecret || !!settings.stripe_secret_key);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <SectionHeader
        title="Payments"
        sub="Take card payments with Stripe, or accept cash. Each service's price and deposit are set on the booking type."
      />

      {/* Stripe */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontWeight: 600, fontSize: 14 }}>Stripe</span>
          <span style={{
            fontSize: 11.5,
            fontWeight: 600,
            color: stripeConnected ? 'var(--sb-green)' : 'var(--sb-muted)',
            background: stripeConnected ? 'var(--sb-green-light)' : 'rgba(0,0,0,0.05)',
            padding: '3px 10px',
            borderRadius: 99,
          }}>
            {stripeConnected ? 'Connected' : 'Not connected'}
          </span>
        </div>

        <FormField label="Publishable key">
          <input className="sb-input" value={settings.stripe_publishable_key ?? ''} onChange={e => onChange('stripe_publishable_key', e.target.value)} placeholder="pk_live_…" />
        </FormField>
        <FormField label="Secret key">
          <input className="sb-input" type="password" value={settings.stripe_secret_key ?? ''} onChange={e => onChange('stripe_secret_key', e.target.value)} placeholder={hasStripeSecret ? 'Saved — enter a new key to replace' : 'sk_live_…'} />
        </FormField>
        <FormField label="Webhook signing secret">
          <input className="sb-input" type="password" value={settings.stripe_webhook_secret ?? ''} onChange={e => onChange('stripe_webhook_secret', e.target.value)} placeholder={hasStripeSecret ? 'Saved — enter a new secret to replace' : 'whsec_…'} />
        </FormField>

        <div style={{ fontSize: 12, color: 'var(--sb-muted)', background: 'rgba(0,0,0,0.03)', borderRadius: 8, padding: '10px 12px', lineHeight: 1.6 }}>
          Find your keys in <strong>Stripe Dashboard → Developers → API keys</strong>. Add a webhook for <code>payment_intent.succeeded</code> and paste its signing secret here. Leave blank to accept cash only.
        </div>
      </div>

      {/* Currency */}
      <FormField label="Currency" hint="Used for Stripe charges and the amounts shown to clients.">
        <select className="sb-input" value={settings.currency ?? 'USD'} onChange={e => onChange('currency', e.target.value)}>
          {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.label}</option>)}
        </select>
      </FormField>

      <SaveRow onSave={onSave} isLoading={isLoading} />
    </div>
  );
};

export default PaymentsPanel;
