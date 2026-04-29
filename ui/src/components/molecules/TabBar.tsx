interface Tab {
  key: string;
  label: string;
  count?: number;
}

interface TabBarProps {
  tabs: Tab[];
  active: string;
  onChange: (key: string) => void;
  size?: 'sm' | 'md';
}

const TabBar = ({ tabs, active, onChange, size = 'md' }: TabBarProps) => {
  const fs = size === 'sm' ? 12.5 : 13;
  const px = size === 'sm' ? '6px 13px' : '6px 14px';

  return (
    <div style={{
      display: 'flex',
      gap: 4,
      background: 'rgba(0,0,0,0.04)',
      borderRadius: 10,
      padding: 4,
      width: 'fit-content',
    }}>
      {tabs.map(t => (
        <button
          key={t.key}
          type="button"
          onClick={() => onChange(t.key)}
          style={{
            fontSize: fs,
            fontWeight: 500,
            padding: px,
            borderRadius: 7,
            border: 'none',
            background: active === t.key ? 'var(--sb-card)' : 'transparent',
            color: active === t.key ? 'var(--sb-text)' : 'var(--sb-muted)',
            boxShadow: active === t.key ? 'var(--sb-shadow-sm)' : 'none',
            transition: 'all 0.15s',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            fontFamily: 'inherit',
          }}
        >
          {t.label}
          {t.count !== undefined && (
            <span style={{ marginLeft: 5, fontSize: 11, opacity: 0.65 }}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
};

export default TabBar;
