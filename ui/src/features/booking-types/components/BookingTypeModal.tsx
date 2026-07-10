import { useState, useEffect, useRef } from '@wordpress/element';
import useForm from '@/hooks/useForm';
import Icon from '@/components/atoms/Icon';
import FormField from '@/components/molecules/FormField';
import Spinner from '@/components/atoms/Spinner';
import type { BookingType } from './BookingTypeCard';
import { centsToDecimal, decimalToCents } from '@/lib/money';

interface BookingTypeModalProps {
  record: BookingType | null;
  onClose: () => void;
  onSuccess: () => void;
}

const DURATION_OPTIONS = [15, 30, 45, 60, 90, 120, 180, 240, 480];
const BUFFER_OPTIONS = [0, 5, 10, 15, 30, 60];
const CLOSE_MS = 160;

// Seed the defaults the form visibly shows so an untouched "Create" submits
// valid data instead of 422-ing on the required duration field.
const withDefaults = (record: BookingType | null): Partial<BookingType> => ({
  duration: 60,
  active: 1,
  ...(record ?? {}),
});

const BookingTypeModal = ({ record, onClose, onSuccess }: BookingTypeModalProps) => {
  const isEdit = !!record?.id;
  const { data: inputs, setData, post, put, isLoading } = useForm<Partial<BookingType>>(withDefaults(record));
  const [isClosing, setIsClosing] = useState(false);
  // Money is kept in `data` as integer cents; these mirror the raw decimal text
  // the owner types so the input isn't reformatted mid-keystroke.
  const [priceInput, setPriceInput] = useState('');
  const [depositInput, setDepositInput] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setData(withDefaults(record));
    setPriceInput(record?.price != null ? centsToDecimal(record.price) : '');
    setDepositInput(
      record?.deposit_amount != null
        ? record.deposit_type === 'fixed'
          ? centsToDecimal(record.deposit_amount)
          : String(record.deposit_amount)
        : ''
    );
    setIsClosing(false);
  }, [record]);

  useEffect(() => {
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, []);

  const close = () => {
    if (isClosing) return;
    setIsClosing(true);
    timer.current = setTimeout(onClose, CLOSE_MS);
  };

  const set = (key: keyof BookingType, val: unknown) =>
    setData(prev => ({ ...prev, [key]: val }));

  const handleSubmit = () => {
    if (isEdit) {
      put(`booking_types/${record!.id}`, { successCallback: () => { onSuccess(); close(); } });
    } else {
      post('booking_types', { successCallback: () => { onSuccess(); close(); } });
    }
  };

  const overlayClass = `sb-overlay ${isClosing ? 'sb-overlay-exit' : 'sb-overlay-enter'}`;
  const panelClass   = isClosing ? 'sb-modal-exit' : 'sb-modal-enter';

  return (
    <div className={overlayClass} onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div
        className={panelClass}
        style={{
          background: 'var(--sb-card)',
          borderRadius: 18,
          width: 480,
          maxWidth: '92vw',
          boxShadow: 'var(--sb-shadow-lg)',
          overflow: 'hidden',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div style={{ padding: '22px 26px 18px', borderBottom: '1px solid var(--sb-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <span style={{ fontWeight: 700, fontSize: 16 }}>
            {isEdit ? 'Edit Booking Type' : 'New Booking Type'}
          </span>
          <button type="button" onClick={close} style={{ background: 'none', border: 'none', color: 'var(--sb-muted)', padding: 4, cursor: 'pointer', display: 'flex' }}>
            <Icon name="x" size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '22px 26px', display: 'flex', flexDirection: 'column', gap: 18, overflowY: 'auto' }}>
          <FormField label="Service Name" required>
            <input
              className="sb-input"
              placeholder="e.g. 60-Min Strategy Call"
              value={inputs.name ?? ''}
              onChange={e => set('name', e.target.value)}
            />
          </FormField>

          <FormField label="Description">
            <textarea
              className="sb-input"
              placeholder="What's included in this session?"
              value={inputs.description ?? ''}
              onChange={e => set('description', e.target.value)}
            />
          </FormField>

          <div className="sb-grid-2" style={{ gap: 14 }}>
            <FormField label="Duration">
              <select className="sb-input" value={inputs.duration ?? 60} onChange={e => set('duration', Number(e.target.value))}>
                {DURATION_OPTIONS.map(v => (
                  <option key={v} value={v}>{v >= 60 ? `${v / 60}h${v % 60 ? ` ${v % 60}m` : ''}` : `${v}m`}</option>
                ))}
              </select>
            </FormField>

            <FormField label={`Price (${soloBooking?.currency ?? 'USD'})`}>
              <input
                className="sb-input"
                type="number"
                min={0}
                step={0.01}
                placeholder="0.00"
                value={priceInput}
                onChange={e => { setPriceInput(e.target.value); set('price', decimalToCents(e.target.value)); }}
              />
            </FormField>
          </div>

          <FormField label="Buffer Time After Session">
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {BUFFER_OPTIONS.map(v => (
                <button
                  key={v}
                  type="button"
                  onClick={() => set('buffer_time', v)}
                  style={{
                    fontSize: 12.5, fontWeight: 500, padding: '7px 12px', borderRadius: 8,
                    border: Number(inputs.buffer_time ?? 0) === v ? '2px solid var(--sb-accent)' : '1px solid var(--sb-border)',
                    background: Number(inputs.buffer_time ?? 0) === v ? 'var(--sb-accent-light)' : 'var(--sb-bg)',
                    color: Number(inputs.buffer_time ?? 0) === v ? 'var(--sb-accent-dark)' : 'var(--sb-muted)',
                    cursor: 'pointer', fontFamily: 'inherit',
                  }}
                >
                  {v === 0 ? 'None' : `${v}m`}
                </button>
              ))}
            </div>
          </FormField>

          <FormField label="Deposit Type">
            <div style={{ display: 'flex', gap: 8 }}>
              {([{ v: '', label: 'No Deposit' }, { v: 'percent', label: 'Percent (%)' }, { v: 'fixed', label: 'Fixed ($)' }] as const).map(({ v, label }) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => { set('deposit_type', v); set('deposit_amount', undefined); setDepositInput(''); }}
                  style={{
                    flex: 1, fontSize: 12.5, fontWeight: 500, padding: '8px 6px', borderRadius: 8,
                    border: (inputs.deposit_type ?? '') === v ? '2px solid var(--sb-accent)' : '1px solid var(--sb-border)',
                    background: (inputs.deposit_type ?? '') === v ? 'var(--sb-accent-light)' : 'var(--sb-bg)',
                    color: (inputs.deposit_type ?? '') === v ? 'var(--sb-accent-dark)' : 'var(--sb-muted)',
                    cursor: 'pointer', fontFamily: 'inherit',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </FormField>

          {inputs.deposit_type && (
            <FormField label={`Deposit Amount ${inputs.deposit_type === 'percent' ? '(%)' : '($)'}`}>
              <input
                className="sb-input"
                type="number"
                min={0}
                max={inputs.deposit_type === 'percent' ? 100 : undefined}
                placeholder={inputs.deposit_type === 'percent' ? '30' : '50.00'}
                value={depositInput}
                onChange={e => {
                  setDepositInput(e.target.value);
                  set('deposit_amount', inputs.deposit_type === 'fixed' ? decimalToCents(e.target.value) : Number(e.target.value));
                }}
              />
            </FormField>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '16px 26px 22px', display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid var(--sb-border)', flexShrink: 0 }}>
          <button type="button" className="sb-btn sb-btn-secondary" onClick={close}>
            Cancel
          </button>
          <button
            type="button"
            className="sb-btn sb-btn-primary"
            onClick={handleSubmit}
            disabled={isLoading}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            {isLoading && <Spinner size={14} color="#fff" />}
            {isEdit ? 'Save Changes' : 'Create Type'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BookingTypeModal;
