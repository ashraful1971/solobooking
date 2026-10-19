import { __, _n, sprintf } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';
import Toggle from '@/components/atoms/Toggle';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import { formatMoney } from '@/lib/money';

interface BookingType {
  id: number;
  name: string;
  description?: string;
  price: number;
  duration: number;
  buffer_time?: number;
  deposit_type?: string;
  deposit_amount?: number;
  active?: boolean | number; // wpdb serves 0/1; the toggle coerces on read
  bookings_count?: number;
}

interface BookingTypeCardProps {
  type: BookingType;
  colorIndex: number;
  onEdit: (type: BookingType) => void;
  onDelete: (id: number) => void;
  onToggleActive: (type: BookingType) => void;
}

const CARD_COLORS = [
  '#c07a3a', '#3a8080', '#7a5aad', '#1a6b8a', '#8a4a1a', '#2a7a5a',
];

const formatDuration = (min: number) => {
  if (min >= 60) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m
      ? sprintf(
          /* translators: 1: hours, 2: minutes, e.g. "1h 30m" */
          __('%1$dh %2$dm', 'solo-booking'),
          h,
          m
        )
      : sprintf(
          /* translators: %d: hours, e.g. "1h" */
          __('%dh', 'solo-booking'),
          h
        );
  }
  return sprintf(
    /* translators: %d: minutes, e.g. "45m" */
    __('%dm', 'solo-booking'),
    min
  );
};

const BookingTypeCard = ({ type, colorIndex, onEdit, onDelete, onToggleActive }: BookingTypeCardProps) => {
  const color = CARD_COLORS[colorIndex % CARD_COLORS.length];
  const isActive = !!Number(type.active ?? 1);

  return (
    <div style={{
      background: 'var(--sb-card)',
      borderRadius: 'var(--sb-radius)',
      boxShadow: 'var(--sb-shadow-sm)',
      border: '1px solid var(--sb-border)',
      overflow: 'hidden',
      opacity: isActive ? 1 : 0.65,
      transition: 'opacity 0.2s, box-shadow 0.2s',
    }}>
      <div style={{ height: 4, background: color }} />
      <div style={{ padding: '18px 20px' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
          <div style={{ flex: 1, minWidth: 0, paddingRight: 12 }}>
            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {type.name}
            </div>
            {type.description && (
              <div style={{ fontSize: 12.5, color: 'var(--sb-muted)', lineHeight: 1.5, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                {type.description}
              </div>
            )}
          </div>
          <Toggle value={isActive} onChange={() => onToggleActive(type)} small />
        </div>

        {/* Meta tags */}
        <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
          <MetaTag icon="clock" label={formatDuration(type.duration)} />
          <MetaTag icon="dollar" label={formatMoney(type.price)} />
          {type.buffer_time ? (
            <MetaTag
              icon="zap"
              label={sprintf(
                /* translators: %d: buffer time in minutes */
                __('%dm buffer', 'solo-booking'),
                type.buffer_time
              )}
            />
          ) : null}
          {type.deposit_type && type.deposit_amount ? (
            <MetaTag
              icon="card"
              label={sprintf(
                /* translators: %s: deposit amount, e.g. "20%" or "$10.00" */
                __('%s deposit', 'solo-booking'),
                type.deposit_type === 'percent' ? `${type.deposit_amount}%` : formatMoney(type.deposit_amount ?? 0)
              )}
            />
          ) : null}
          {type.bookings_count !== undefined && (
            <MetaTag
              icon="users"
              label={sprintf(
                /* translators: %d: number of bookings */
                _n('%d booking', '%d bookings', type.bookings_count, 'solo-booking'),
                type.bookings_count
              )}
            />
          )}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--sb-border)' }}>
          <button
            type="button"
            className="sb-btn sb-btn-ghost"
            onClick={() => onEdit(type)}
          >
            <Icon name="edit" size={13} /> {__('Edit', 'solo-booking')}
          </button>
          <div style={{ marginLeft: 'auto' }}>
            <ConfirmationDialog
              title={__('Delete booking type?', 'solo-booking')}
              description={__('A type with existing bookings is archived instead of deleted, so those bookings are preserved.', 'solo-booking')}
              actionCallback={() => onDelete(type.id)}
            >
              <button type="button" className="sb-btn sb-btn-danger">
                <Icon name="trash" size={13} /> {__('Delete', 'solo-booking')}
              </button>
            </ConfirmationDialog>
          </div>
        </div>
      </div>
    </div>
  );
};

const MetaTag = ({ icon, label }: { icon: Parameters<typeof Icon>[0]['name']; label: string }) => (
  <span style={{
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    fontSize: 12.5,
    color: 'var(--sb-muted)',
    background: 'var(--sb-bg)',
    borderRadius: 6,
    padding: '4px 10px',
  }}>
    <Icon name={icon} size={13} /> {label}
  </span>
);

export type { BookingType };
export default BookingTypeCard;
