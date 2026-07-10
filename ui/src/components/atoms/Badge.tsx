interface BadgeProps {
  status: string;
  className?: string;
}

const statusMap: Record<string, { bg: string; color: string; label: string }> = {
  confirmed:  { bg: 'var(--sb-green-light)', color: 'var(--sb-green)',  label: 'Confirmed'  },
  approved:   { bg: 'var(--sb-green-light)', color: 'var(--sb-green)',  label: 'Approved'   },
  pending:    { bg: 'oklch(0.96 0.04 70)',   color: 'oklch(0.62 0.13 70)', label: 'Pending' },
  cancelled:  { bg: 'var(--sb-red-light)',   color: 'var(--sb-red)',    label: 'Cancelled'  },
  rejected:   { bg: 'var(--sb-red-light)',   color: 'var(--sb-red)',    label: 'Rejected'   },
  expired:    { bg: 'rgba(0,0,0,0.06)',      color: 'var(--sb-muted)',  label: 'Expired'    },
  completed:  { bg: 'oklch(0.96 0.03 250)',  color: 'oklch(0.55 0.10 250)', label: 'Completed' },
  paid:       { bg: 'var(--sb-teal-light)',  color: 'var(--sb-teal)',   label: 'Paid'       },
  refunded:   { bg: 'oklch(0.96 0.03 280)',  color: 'oklch(0.55 0.10 280)', label: 'Refunded' },
  active:     { bg: 'var(--sb-green-light)', color: 'var(--sb-green)',  label: 'Active'     },
  inactive:   { bg: 'rgba(0,0,0,0.06)',      color: 'var(--sb-muted)',  label: 'Inactive'   },
  stripe:     { bg: 'var(--sb-teal-light)',  color: 'var(--sb-teal)',   label: 'Stripe'     },
  paypal:     { bg: 'oklch(0.96 0.04 250)',  color: 'oklch(0.50 0.12 250)', label: 'PayPal' },
  offline:    { bg: 'oklch(0.96 0.04 70)',   color: 'oklch(0.55 0.13 70)', label: 'Offline' },
};

const Badge = ({ status, className }: BadgeProps) => {
  const key = status?.toLowerCase() ?? '';
  const s = statusMap[key] ?? { bg: 'rgba(0,0,0,0.06)', color: 'var(--sb-muted)', label: status };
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
