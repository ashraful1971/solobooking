import { useState } from '@wordpress/element';
import SectionHeader from '@/components/molecules/SectionHeader';
import TabBar from '@/components/molecules/TabBar';
import FormField from '@/components/molecules/FormField';
import SaveRow from '@/components/molecules/SaveRow';
import Toggle from '@/components/atoms/Toggle';
import Icon from '@/components/atoms/Icon';

interface PaymentsPanelProps {
  settings: Record<string, string>;
  onChange: (key: string, val: string) => void;
  onSave: () => void;
  isLoading: boolean;
}

const SUB_TABS = [
  { key: 'gateways',   label: 'Gateways'   },
  { key: 'collection', label: 'Collection' },
  { key: 'offline',    label: 'Offline'    },
  { key: 'currency',   label: 'Currency'   },
];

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

interface GatewayCardProps {
  id: string;
  logo: string;
  name: string;
  desc: string;
  connected: boolean;
  isActive: boolean;
  onSetActive: () => void;
  onDisconnect: () => void;
  children: React.ReactNode;
}

const GatewayCard = ({ id, logo, name, desc, connected, isActive, onSetActive, onDisconnect, children }: GatewayCardProps) => {
  const [open, setOpen] = useState(false);
  return (
    <div style={{
      borderRadius: 12,
      border: `1.5px solid ${isActive && connected ? 'var(--sb-accent)' : 'var(--sb-border)'}`,
      background: isActive && connected ? 'var(--sb-accent-light)' : 'var(--sb-bg)',
      overflow: 'hidden',
      transition: 'all 0.2s',
    }}>
      <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ width: 42, height: 42, borderRadius: 10, background: '#fff', border: '1px solid var(--sb-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 20 }}>
          {logo}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 2 }}>{name}</div>
          <div style={{ fontSize: 12, color: 'var(--sb-muted)' }}>{desc}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {connected
            ? <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--sb-green)', background: 'var(--sb-green-light)', padding: '3px 10px', borderRadius: 99 }}>Connected</span>
            : <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--sb-muted)', background: 'rgba(0,0,0,0.05)', padding: '3px 10px', borderRadius: 99 }}>Not connected</span>
          }
          <button
            type="button"
            onClick={() => setOpen(o => !o)}
            style={{ background: 'none', border: 'none', color: 'var(--sb-muted)', padding: 4, display: 'flex', transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'none', cursor: 'pointer' }}
          >
            <Icon name="chevronDown" size={16} />
          </button>
        </div>
      </div>
      {open && (
        <div style={{ padding: '0 16px 16px', borderTop: '1px solid var(--sb-border)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {children}
          <div style={{ display: 'flex', gap: 8 }}>
            {connected ? (
              <>
                <button
                  type="button"
                  onClick={onSetActive}
                  style={{
                    fontSize: 13, fontWeight: 500, padding: '8px 16px', borderRadius: 8,
                    background: isActive ? 'var(--sb-accent)' : 'var(--sb-card)',
                    border: isActive ? 'none' : '1px solid var(--sb-border)',
                    color: isActive ? '#fff' : 'var(--sb-text)',
                    cursor: 'pointer', fontFamily: 'inherit',
                  }}
                >
                  {isActive ? '✓ Active Gateway' : 'Set as Active'}
                </button>
                <button
                  type="button"
                  onClick={onDisconnect}
                  style={{ fontSize: 13, fontWeight: 500, padding: '8px 16px', borderRadius: 8, background: 'none', border: '1px solid var(--sb-border)', color: 'var(--sb-red)', cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  Disconnect
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {}}
                className="sb-btn sb-btn-primary"
                style={{ fontSize: 13, padding: '8px 20px' }}
              >
                Connect
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const PaymentsPanel = ({ settings, onChange, onSave, isLoading }: PaymentsPanelProps) => {
  const [tab, setTab] = useState('gateways');
  const [activeGateway, setActiveGateway] = useState(settings.active_gateway ?? 'stripe');

  const stripeConnected = !!(settings.stripe_publishable_key && settings.stripe_secret_key);
  const paymentMode = settings.payment_mode ?? 'full';
  const advPayment = settings.require_advance_payment !== 'false';
  const depositPct = Number(settings.deposit_percent ?? 30);
  const offlineEnabled = settings.offline_enabled !== 'false';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <SectionHeader title="Payments" sub="Configure how you collect payment from clients" />

      <TabBar tabs={SUB_TABS} active={tab} onChange={setTab} size="sm" />

      {/* ── Gateways ── */}
      {tab === 'gateways' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <GatewayCard
            id="stripe"
            logo="💳"
            name="Stripe"
            desc="Accept credit & debit cards worldwide"
            connected={stripeConnected}
            isActive={activeGateway === 'stripe'}
            onSetActive={() => { setActiveGateway('stripe'); onChange('active_gateway', 'stripe'); }}
            onDisconnect={() => { onChange('stripe_publishable_key', ''); onChange('stripe_secret_key', ''); onChange('stripe_webhook_secret', ''); }}
          >
            <FormField label="Publishable Key">
              <input className="sb-input" value={settings.stripe_publishable_key ?? ''} onChange={e => onChange('stripe_publishable_key', e.target.value)} placeholder="pk_live_…" />
            </FormField>
            <FormField label="Secret Key">
              <input className="sb-input" type="password" value={settings.stripe_secret_key ?? ''} onChange={e => onChange('stripe_secret_key', e.target.value)} placeholder="sk_live_…" />
            </FormField>
            <FormField label="Webhook Secret">
              <input className="sb-input" type="password" value={settings.stripe_webhook_secret ?? ''} onChange={e => onChange('stripe_webhook_secret', e.target.value)} placeholder="whsec_…" />
            </FormField>
            <div style={{ fontSize: 12, color: 'var(--sb-muted)', background: 'rgba(0,0,0,0.03)', borderRadius: 8, padding: '10px 12px', lineHeight: 1.6 }}>
              Get your keys from <strong>Stripe Dashboard</strong> → Developers → API keys. Use <code>pk_test_…</code> while testing.
            </div>
          </GatewayCard>

          {!stripeConnected && (
            <div style={{ background: 'oklch(0.96 0.04 70)', border: '1px solid oklch(0.88 0.08 70)', borderRadius: 10, padding: '13px 15px', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <Icon name="info" size={15} stroke="oklch(0.55 0.13 70)" />
              <div style={{ fontSize: 12.5, color: 'oklch(0.40 0.10 70)', lineHeight: 1.6 }}>
                Connect Stripe to enable online payments. You can still accept offline payment without a gateway.
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Collection ── */}
      {tab === 'collection' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', background: 'var(--sb-bg)', borderRadius: 12 }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 2 }}>Require Advance Payment</div>
              <div style={{ fontSize: 12.5, color: 'var(--sb-muted)' }}>Collect payment at time of booking</div>
            </div>
            <Toggle value={advPayment} onChange={v => onChange('require_advance_payment', String(v))} />
          </div>

          {advPayment && (
            <>
              <FormField label="Payment Amount">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                  {[
                    { key: 'full',    title: 'Full Payment',    desc: '100% at booking' },
                    { key: 'partial', title: 'Partial Deposit', desc: 'Set % upfront'   },
                    { key: 'fixed',   title: 'Fixed Deposit',   desc: 'Fixed $ amount'  },
                  ].map(opt => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => onChange('payment_mode', opt.key)}
                      style={{
                        textAlign: 'left', padding: '12px 14px', borderRadius: 10,
                        border: paymentMode === opt.key ? '2px solid var(--sb-accent)' : '1px solid var(--sb-border)',
                        background: paymentMode === opt.key ? 'var(--sb-accent-light)' : 'var(--sb-bg)',
                        cursor: 'pointer', fontFamily: 'inherit',
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: 13, color: paymentMode === opt.key ? 'var(--sb-accent-dark)' : 'var(--sb-text)', marginBottom: 3 }}>
                        {opt.title}
                      </div>
                      <div style={{ fontSize: 11.5, color: paymentMode === opt.key ? 'var(--sb-accent-dark)' : 'var(--sb-muted)', opacity: 0.8 }}>
                        {opt.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </FormField>

              {paymentMode === 'partial' && (
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--sb-muted)', display: 'block', marginBottom: 10 }}>
                    Deposit: <strong style={{ color: 'var(--sb-accent)' }}>{depositPct}%</strong>
                  </label>
                  <input type="range" min={10} max={100} step={5} value={depositPct} onChange={e => onChange('deposit_percent', e.target.value)} style={{ width: '100%' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--sb-subtle)', marginTop: 4 }}>
                    <span>10%</span><span>50%</span><span>100%</span>
                  </div>
                </div>
              )}

              {paymentMode === 'fixed' && (
                <FormField label="Fixed Deposit Amount">
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--sb-muted)', fontSize: 14 }}>$</span>
                    <input className="sb-input" type="number" placeholder="50.00" style={{ paddingLeft: 26 }} value={settings.fixed_deposit ?? ''} onChange={e => onChange('fixed_deposit', e.target.value)} />
                  </div>
                </FormField>
              )}

              <FormField label="Redirect URL after payment">
                <input className="sb-input" placeholder="https://yoursite.com/thank-you" value={settings.redirect_url ?? ''} onChange={e => onChange('redirect_url', e.target.value)} />
              </FormField>
            </>
          )}
        </div>
      )}

      {/* ── Offline ── */}
      {tab === 'offline' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', background: 'var(--sb-bg)', borderRadius: 12 }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 2 }}>Enable Offline Payment</div>
              <div style={{ fontSize: 12.5, color: 'var(--sb-muted)' }}>Allow clients to book and pay later</div>
            </div>
            <Toggle value={offlineEnabled} onChange={v => onChange('offline_enabled', String(v))} />
          </div>

          {offlineEnabled && (
            <>
              <div>
                <label style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--sb-muted)', display: 'block', marginBottom: 10 }}>
                  Accepted offline methods
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {[
                    { key: 'offline_bank',    label: 'Bank Transfer',       desc: 'Client pays via wire or ACH transfer' },
                    { key: 'offline_cash',    label: 'Cash on Session',     desc: 'Client pays in person at appointment' },
                    { key: 'offline_invoice', label: 'Invoice / Pay Later', desc: 'Send an invoice after the session'    },
                  ].map(m => (
                    <div key={m.key} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: 'var(--sb-bg)', borderRadius: 10, border: `1px solid ${settings[m.key] !== 'false' ? 'var(--sb-border)' : 'transparent'}` }}>
                      <Toggle value={settings[m.key] !== 'false'} onChange={v => onChange(m.key, String(v))} small />
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 13.5 }}>{m.label}</div>
                        <div style={{ fontSize: 12, color: 'var(--sb-muted)' }}>{m.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <FormField label="Payment instructions (shown to client after booking)">
                <textarea className="sb-input" value={settings.offline_instructions ?? ''} onChange={e => onChange('offline_instructions', e.target.value)} style={{ height: 90 }} placeholder="Please transfer payment within 48 hours…" />
              </FormField>

              <FormField label="Payment deadline">
                <select className="sb-input" value={settings.offline_deadline ?? '48'} onChange={e => onChange('offline_deadline', e.target.value)}>
                  <option value="24">24 hours after booking</option>
                  <option value="48">48 hours after booking</option>
                  <option value="72">72 hours after booking</option>
                  <option value="168">1 week after booking</option>
                  <option value="before">Before session date</option>
                </select>
              </FormField>
            </>
          )}
        </div>
      )}

      {/* ── Currency ── */}
      {tab === 'currency' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <FormField label="Currency">
              <select className="sb-input" value={settings.currency ?? 'USD'} onChange={e => onChange('currency', e.target.value)}>
                {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.label}</option>)}
              </select>
            </FormField>
            <FormField label="Symbol Position">
              <select className="sb-input" value={settings.currency_position ?? 'before'} onChange={e => onChange('currency_position', e.target.value)}>
                <option value="before">Before amount ($100)</option>
                <option value="after">After amount (100$)</option>
              </select>
            </FormField>
            <FormField label="Thousands Separator">
              <select className="sb-input" value={settings.thousands_sep ?? 'comma'} onChange={e => onChange('thousands_sep', e.target.value)}>
                <option value="comma">Comma (1,000)</option>
                <option value="period">Period (1.000)</option>
                <option value="none">None (1000)</option>
              </select>
            </FormField>
            <FormField label="Decimal Separator">
              <select className="sb-input" value={settings.decimal_sep ?? 'period'} onChange={e => onChange('decimal_sep', e.target.value)}>
                <option value="period">Period (10.00)</option>
                <option value="comma">Comma (10,00)</option>
              </select>
            </FormField>
          </div>
          <div style={{ background: 'var(--sb-bg)', borderRadius: 10, padding: '13px 15px', border: '1px solid var(--sb-border)' }}>
            <div style={{ fontSize: 12, color: 'var(--sb-muted)', marginBottom: 6 }}>Preview</div>
            <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em' }}>$1,250.00</div>
          </div>
        </div>
      )}

      <SaveRow onSave={onSave} isLoading={isLoading} />
    </div>
  );
};

export default PaymentsPanel;
