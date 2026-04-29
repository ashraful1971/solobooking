import { useState } from '@wordpress/element';
import SectionHeader from '@/components/molecules/SectionHeader';
import TabBar from '@/components/molecules/TabBar';
import SaveRow from '@/components/molecules/SaveRow';
import Icon from '@/components/atoms/Icon';
import Toggle from '@/components/atoms/Toggle';
import FormField from '@/components/molecules/FormField';
import WorkingDaysInput from '@/components/WorkingDaysInput';
import CustomAvailabilityInput from '@/components/CustomAvailabilityInput';

interface AvailabilityPanelProps {
  settings: Record<string, string>;
  onChange: (key: string, val: unknown) => void;
  onSave: () => void;
  isLoading: boolean;
}

const SUB_TABS = [
  { key: 'weekly',    label: 'Weekly Schedule' },
  { key: 'custom',   label: 'Custom Hours'     },
  { key: 'buffer',   label: 'Buffer & Notice'  },
];

const BUFFER_OPTIONS = [0, 5, 10, 15, 30];

const NOTICE_OPTIONS = [
  { value: '1', label: '1 hour' },
  { value: '2', label: '2 hours' },
  { value: '4', label: '4 hours' },
  { value: '12', label: '12 hours' },
  { value: '24', label: '24 hours' },
  { value: '48', label: '48 hours' },
];

const ADVANCE_OPTIONS = [
  { value: '14', label: '2 weeks' },
  { value: '30', label: '1 month' },
  { value: '60', label: '2 months' },
  { value: '90', label: '3 months' },
  { value: '180', label: '6 months' },
];

const BufferChips = ({ value, onChange }: { value: number; onChange: (v: number) => void }) => (
  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
    {BUFFER_OPTIONS.map(v => (
      <button
        key={v}
        type="button"
        onClick={() => onChange(v)}
        style={{
          fontSize: 13,
          fontWeight: 500,
          padding: '8px 14px',
          borderRadius: 8,
          border: value === v ? '2px solid var(--sb-accent)' : '1px solid var(--sb-border)',
          background: value === v ? 'var(--sb-accent-light)' : 'var(--sb-bg)',
          color: value === v ? 'var(--sb-accent-dark)' : 'var(--sb-muted)',
          cursor: 'pointer',
          fontFamily: 'inherit',
        }}
      >
        {v === 0 ? 'None' : `${v}m`}
      </button>
    ))}
  </div>
);

const AvailabilityPanel = ({ settings, onChange, onSave, isLoading }: AvailabilityPanelProps) => {
  const [tab, setTab] = useState('weekly');
  const bufferBefore = Number(settings.buffer_before ?? 0);
  const bufferAfter  = Number(settings.buffer_after ?? 0);
  const timeInterval = Number(settings.time_interval ?? 30);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <SectionHeader title="Availability" sub="Control exactly when clients can book with you" />

      <TabBar tabs={SUB_TABS} active={tab} onChange={setTab} size="sm" />

      {/* ── Weekly schedule ── */}
      {tab === 'weekly' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ background: 'var(--sb-bg)', borderRadius: 10, padding: '13px 15px', fontSize: 13, color: 'var(--sb-muted)', lineHeight: 1.6 }}>
            Set your regular weekly hours. Clients can only book during these times.
          </div>
          <WorkingDaysInput
            label=""
            name="availability"
            value={settings.availability}
            minuteInterval={timeInterval}
            onChange={(name: string, val: unknown) => onChange(name, val)}
          />
          <div className="sb-grid-2" style={{ marginTop: 8 }}>
            <FormField label="Time slot interval">
              <select className="sb-input" value={timeInterval} onChange={e => onChange('time_interval', e.target.value)}>
                {[10, 15, 20, 30, 45, 60].map(v => (
                  <option key={v} value={v}>{v} minutes</option>
                ))}
              </select>
            </FormField>
          </div>
        </div>
      )}

      {/* ── Custom hours ── */}
      {tab === 'custom' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ background: 'var(--sb-bg)', borderRadius: 10, padding: '13px 15px', fontSize: 13, color: 'var(--sb-muted)', lineHeight: 1.6 }}>
            Override your weekly schedule for specific dates — special events, early starts, or late finishes. These take priority over regular hours.
          </div>
          <CustomAvailabilityInput
            label=""
            name="custom_availability"
            value={settings.custom_availability}
            minuteInterval={timeInterval}
            onChange={(name: string, val: unknown) => onChange(name, val)}
          />
        </div>
      )}

      {/* ── Buffer & notice ── */}
      {tab === 'buffer' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div>
            <label style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--sb-muted)', display: 'block', marginBottom: 10 }}>
              Buffer before sessions
            </label>
            <BufferChips value={bufferBefore} onChange={v => onChange('buffer_before', String(v))} />
            <div style={{ fontSize: 12, color: 'var(--sb-muted)', marginTop: 7 }}>
              Prep time blocked before each session starts.
            </div>
          </div>

          <div>
            <label style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--sb-muted)', display: 'block', marginBottom: 10 }}>
              Buffer after sessions
            </label>
            <BufferChips value={bufferAfter} onChange={v => onChange('buffer_after', String(v))} />
            <div style={{ fontSize: 12, color: 'var(--sb-muted)', marginTop: 7 }}>
              Recovery / wrap-up time blocked after each session ends.
            </div>
          </div>

          <div style={{ height: 1, background: 'var(--sb-border)' }} />

          <div className="sb-grid-2">
            <FormField label="Minimum booking notice">
              <select className="sb-input" value={settings.min_notice ?? '1'} onChange={e => onChange('min_notice', e.target.value)}>
                {NOTICE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </FormField>
            <FormField label="Max days in advance">
              <select className="sb-input" value={settings.max_advance ?? '30'} onChange={e => onChange('max_advance', e.target.value)}>
                {ADVANCE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </FormField>
          </div>
        </div>
      )}

      <SaveRow onSave={onSave} isLoading={isLoading} />
    </div>
  );
};

export default AvailabilityPanel;
