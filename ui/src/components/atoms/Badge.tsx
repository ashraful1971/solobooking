import { __ } from '@wordpress/i18n';

interface BadgeProps {
  status: string;
  className?: string;
}

const statusMap = (): Record<string, { bg: string; color: string; label: string }> => ({
  confirmed:  { bg: 'var(--sb-green-light)', color: 'var(--sb-green)',  label: __('Confirmed', 'solo-booking')  },
  approved:   { bg: 'var(--sb-green-light)', color: 'var(--sb-green)',  label: __('Approved', 'solo-booking')   },
  pending:    { bg: 'oklch(0.96 0.04 70)',   color: 'oklch(0.62 0.13 70)', label: __('Pending', 'solo-booking') },
  cancelled:  { bg: 'var(--sb-red-light)',   color: 'var(--sb-red)',    label: __('Cancelled', 'solo-booking')  },
  rejected:   { bg: 'var(--sb-red-light)',   color: 'var(--sb-red)',    label: __('Rejected', 'solo-booking')   },
  expired:    { bg: 'rgba(0,0,0,0.06)',      color: 'var(--sb-muted)',  label: __('Expired', 'solo-booking')    },
  completed:  { bg: 'oklch(0.96 0.03 250)',  color: 'oklch(0.55 0.10 250)', label: __('Completed', 'solo-booking') },
  paid:       { bg: 'var(--sb-teal-light)',  color: 'var(--sb-teal)',   label: __('Paid', 'solo-booking')       },
  refunded:   { bg: 'oklch(0.96 0.03 280)',  color: 'oklch(0.55 0.10 280)', label: __('Refunded', 'solo-booking') },
  active:     { bg: 'var(--sb-green-light)', color: 'var(--sb-green)',  label: __('Active', 'solo-booking')     },
  inactive:   { bg: 'rgba(0,0,0,0.06)',      color: 'var(--sb-muted)',  label: __('Inactive', 'solo-booking')   },
  stripe:     { bg: 'var(--sb-teal-light)',  color: 'var(--sb-teal)',   label: __('Stripe', 'solo-booking')     },
  paypal:     { bg: 'oklch(0.96 0.04 250)',  color: 'oklch(0.50 0.12 250)', label: __('PayPal', 'solo-booking') },
  offline:    { bg: 'oklch(0.96 0.04 70)',   color: 'oklch(0.55 0.13 70)', label: __('Offline', 'solo-booking') },
});

const Badge = ({ status, className }: BadgeProps) => {
  const key = status?.toLowerCase() ?? '';
  const s = statusMap()[key] ?? { bg: 'rgba(0,0,0,0.06)', color: 'var(--sb-muted)', label: status };
  return (
    <span
      className={className}
      style={{
        background: s.bg,
        color: s.color,
        fontSize: 11,
        fontWeight: 500,
        padding: '3px 9px',
        borderRadius: 99,
        letterSpacing: '0.02em',
        whiteSpace: 'nowrap',
        display: 'inline-block',
      }}
    >
      {s.label}
    </span>
  );
};

export default Badge;
