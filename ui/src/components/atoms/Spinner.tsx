import { __ } from '@wordpress/i18n';

interface SpinnerProps {
  size?: number;
  color?: string;
}

const Spinner = ({ size = 20, color = 'var(--sb-accent)' }: SpinnerProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className="sb-spin"
    aria-label={__('Loading', 'solo-booking')}
    style={{ flexShrink: 0 }}
  >
    <circle cx="12" cy="12" r="9" stroke={color} strokeOpacity="0.2" strokeWidth="2.5" />
    <path d="M12 3a9 9 0 0 1 9 9" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export default Spinner;
