interface ToggleProps {
  value: boolean;
  onChange: (val: boolean) => void;
  small?: boolean;
  disabled?: boolean;
}

const Toggle = ({ value, onChange, small, disabled }: ToggleProps) => {
  const s = small ? 18 : 22;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      disabled={disabled}
      onClick={() => !disabled && onChange(!value)}
      style={{
        width: s * 2,
        height: s,
        borderRadius: s,
        border: 'none',
        background: value ? 'var(--sb-accent)' : 'rgba(0,0,0,0.12)',
        position: 'relative',
        transition: 'background 0.2s',
        flexShrink: 0,
        padding: 0,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: 2,
          left: value ? s - 2 : 2,
          width: s - 4,
          height: s - 4,
          borderRadius: '50%',
          background: '#fff',
          transition: 'left 0.2s',
          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
          display: 'block',
        }}
      />
    </button>
  );
};

export default Toggle;
