import { useLocation, useNavigate } from 'react-router';
import Icon, { type IconName } from '@/components/atoms/Icon';
import Avatar from '@/components/atoms/Avatar';

interface NavItem {
  key: string;
  path: string;
  icon: IconName;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard',     path: '/dashboard',     icon: 'grid',     label: 'Dashboard'     },
  { key: 'booking-types', path: '/booking_types', icon: 'list',     label: 'Booking Types' },
  { key: 'bookings',      path: '/bookings',      icon: 'calendar', label: 'Bookings'      },
  { key: 'payments',      path: '/payments',      icon: 'card',     label: 'Payments'      },
  { key: 'settings',      path: '/options',       icon: 'settings', label: 'Settings'      },
];

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div style={{
      width: 'var(--sb-sidebar-w)',
      minWidth: 'var(--sb-sidebar-w)',
      background: 'var(--sb-sidebar)',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Logo */}
      <div style={{ padding: '26px 20px 22px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32,
            height: 32,
            borderRadius: 9,
            background: 'var(--sb-accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 10px rgba(192,122,58,0.4)',
            flexShrink: 0,
          }}>
            <span style={{ fontFamily: "'Instrument Serif', serif", color: '#fff', fontSize: 19, fontStyle: 'italic', lineHeight: 1 }}>
              S
            </span>
          </div>
          <div>
            <div style={{ fontFamily: "'Instrument Serif', serif", color: '#fff', fontSize: 16, fontWeight: 400, lineHeight: 1.1 }}>
              Solo<span style={{ fontStyle: 'italic' }}>Booking</span>
            </div>
            <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.35)', letterSpacing: '0.04em', marginTop: 1 }}>
              FOR WORDPRESS
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding: '12px 10px', flex: 1, overflowY: 'auto' }}>
        {NAV_ITEMS.map(item => {
          const active = isActive(item.path);
          return (
            <NavButton
              key={item.key}
              item={item}
              active={active}
              onClick={() => navigate(item.path)}
            />
          );
        })}
      </nav>

      {/* Profile footer */}
      <div style={{ padding: '14px 12px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', borderRadius: 9 }}>
          <Avatar name="Admin" size={30} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              Administrator
            </div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              SoloBooking
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface NavButtonProps {
  item: NavItem;
  active: boolean;
  onClick: () => void;
}

const NavButton = ({ item, active, onClick }: NavButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 11,
      width: '100%',
      padding: '10px 12px',
      borderRadius: 9,
      border: 'none',
      textAlign: 'left',
      background: active ? 'rgba(255,255,255,0.08)' : 'transparent',
      color: active ? '#fff' : 'rgba(255,255,255,0.45)',
      fontSize: 13.5,
      fontWeight: active ? 500 : 400,
      marginBottom: 2,
      transition: 'color 0.15s, background 0.15s',
      fontFamily: "'DM Sans', sans-serif",
      position: 'relative',
      cursor: 'pointer',
    }}
    onMouseEnter={e => {
      if (!active) {
        (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.75)';
        (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)';
      }
    }}
    onMouseLeave={e => {
      (e.currentTarget as HTMLButtonElement).style.color = active ? '#fff' : 'rgba(255,255,255,0.45)';
      (e.currentTarget as HTMLButtonElement).style.background = active ? 'rgba(255,255,255,0.08)' : 'transparent';
    }}
  >
    {active && (
      <span style={{
        position: 'absolute',
        left: 0,
        top: '50%',
        transform: 'translateY(-50%)',
        width: 3,
        height: 18,
        background: 'var(--sb-accent)',
        borderRadius: '0 3px 3px 0',
      }} />
    )}
    <Icon name={item.icon} size={15} stroke="currentColor" />
    {item.label}
  </button>
);

export default Sidebar;
