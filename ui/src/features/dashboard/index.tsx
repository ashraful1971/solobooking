import { useEffect } from '@wordpress/element';
import { useNavigate } from 'react-router';
import useForm from '@/hooks/useForm';
import StatCard from '@/components/molecules/StatCard';
import PageHeader from '@/components/molecules/PageHeader';
import Icon from '@/components/atoms/Icon';
import Skeleton from '@/components/atoms/Skeleton';
import UpcomingBookings from './components/UpcomingBookings';
import TodaySchedule from './components/TodaySchedule';
import { getBaseURL } from '@/lib/utils';
import { formatMoney } from '@/lib/money';

interface DashboardData {
  total_bookings: number;
  approved_bookings: number;
  pending_bookings: number;
  total_revenue: string | number;
  upcoming_bookings: Record<string, unknown>[];
}

/* ── Skeleton ──────────────────────────────────── */
const StatCardSkeleton = () => (
  <div style={{ background: 'var(--sb-card)', borderRadius: 'var(--sb-radius)', padding: '20px 22px', boxShadow: 'var(--sb-shadow-sm)', border: '1px solid var(--sb-border)' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Skeleton width={72} height={11} />
        <Skeleton width={52} height={28} />
      </div>
      <Skeleton width={38} height={38} radius={10} />
    </div>
    <Skeleton width={110} height={11} />
  </div>
);

const UpcomingBookingsSkeleton = () => (
  <div style={{ background: 'var(--sb-card)', borderRadius: 'var(--sb-radius)', boxShadow: 'var(--sb-shadow-sm)', border: '1px solid var(--sb-border)', overflow: 'hidden' }}>
    <div style={{ padding: '18px 22px 14px', borderBottom: '1px solid var(--sb-border)' }}>
      <Skeleton width={148} height={14} />
    </div>
    {[80, 65, 80, 65, 80].map((w, i) => (
      <div key={i} style={{ padding: '14px 22px', display: 'flex', alignItems: 'center', gap: 14, borderBottom: i < 4 ? '1px solid var(--sb-border)' : 'none' }}>
        <Skeleton width={36} height={36} radius={18} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Skeleton width={`${w}%`} height={13} />
          <Skeleton width="40%" height={11} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
          <Skeleton width={82} height={11} />
          <Skeleton width={58} height={20} radius={99} />
        </div>
        <Skeleton width={44} height={14} />
      </div>
    ))}
  </div>
);

const TodayScheduleSkeleton = () => (
  <div style={{ background: 'var(--sb-card)', borderRadius: 'var(--sb-radius)', padding: '18px 20px', boxShadow: 'var(--sb-shadow-sm)', border: '1px solid var(--sb-border)' }}>
    <Skeleton width={120} height={14} style={{ marginBottom: 16 }} />
    {[100, 90, 80].map((w, i) => (
      <div key={i} style={{ display: 'flex', gap: 12, marginBottom: i < 2 ? 14 : 0, alignItems: 'center' }}>
        <Skeleton width={3} height={40} radius={99} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <Skeleton width={56} height={11} />
          <Skeleton width={w} height={13} />
          <Skeleton width={72} height={11} />
        </div>
      </div>
    ))}
  </div>
);

const DashboardSkeleton = () => (
  <>
    <div className="sb-grid-4" style={{ marginBottom: 24 }}>
      {[0, 1, 2, 3].map(i => <StatCardSkeleton key={i} />)}
    </div>
    <div className="sb-grid-sidebar">
      <UpcomingBookingsSkeleton />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <TodayScheduleSkeleton />
        <Skeleton height={118} radius={14} />
        <Skeleton height={72}  radius={14} />
      </div>
    </div>
  </>
);

/* ── Page ──────────────────────────────────────── */
const Dashboard = () => {
  const { data, get, isLoading } = useForm<DashboardData | null>(null);
  const navigate = useNavigate();

  useEffect(() => { get('dashboard'); }, []);

  const bookingUrl = `${getBaseURL()}book`;
  const copyLink   = () => navigator.clipboard?.writeText(bookingUrl);

  return (
    <div className="sb-page">
      <PageHeader
        title="Dashboard"
        actions={
          <>
            <button type="button" className="sb-btn sb-btn-secondary" onClick={copyLink}>
              <Icon name="link" size={14} /> Booking Link
            </button>
            <button type="button" className="sb-btn sb-btn-primary" onClick={() => navigate('/bookings')}>
              <Icon name="plus" size={14} /> New Booking
            </button>
          </>
        }
      />

      {isLoading && !data ? <DashboardSkeleton /> : (
        <>
          <div className="sb-grid-4" style={{ marginBottom: 24 }}>
            <StatCard icon="calendar" label="Total Bookings"  value={data?.total_bookings ?? 0}   sub="All time"              sparkData={[3,5,4,7,6,8,data?.total_bookings ?? 0]}           color="var(--sb-accent)" />
            <StatCard icon="check"    label="Approved"        value={data?.approved_bookings ?? 0} sub="Confirmed sessions"   sparkData={[2,3,4,5,4,6,data?.approved_bookings ?? 0]}        color="var(--sb-green)" />
            <StatCard icon="clock"    label="Pending"         value={data?.pending_bookings ?? 0}  sub="Awaiting confirmation" sparkData={[1,2,1,3,2,1,data?.pending_bookings ?? 0]}         color="oklch(0.62 0.13 70)" />
            <StatCard icon="dollar"   label="Est. Revenue"    value={formatMoney(Number(data?.total_revenue ?? 0))} sub="Total estimated"   sparkData={[100,200,180,300,280,350,Number(data?.total_revenue ?? 0)]} color="var(--sb-teal)" />
          </div>

          <div className="sb-grid-sidebar">
            <UpcomingBookings
              bookings={data?.upcoming_bookings as Parameters<typeof UpcomingBookings>[0]['bookings']}
              onViewAll={() => navigate('/bookings')}
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <TodaySchedule bookings={data?.upcoming_bookings?.slice(0, 3) as Parameters<typeof TodaySchedule>[0]['bookings']} />

              <div style={{ background: 'var(--sb-sidebar)', borderRadius: 'var(--sb-radius)', padding: '18px 20px', color: '#fff' }}>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 4, fontWeight: 500 }}>Your booking page</div>
                <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 14, color: 'rgba(255,255,255,0.8)', wordBreak: 'break-all' }}>
                  {bookingUrl}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" onClick={copyLink} style={{ flex: 1, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, padding: '8px 12px', fontSize: 12, fontWeight: 500, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, cursor: 'pointer', fontFamily: 'inherit' }}>
                    <Icon name="copy" size={13} /> Copy
                  </button>
                  <a href={bookingUrl} target="_blank" rel="noopener noreferrer" style={{ flex: 1, background: 'var(--sb-accent)', border: 'none', borderRadius: 8, padding: '8px 12px', fontSize: 12, fontWeight: 500, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none' }}>
                    <Icon name="eye" size={13} /> Preview
                  </a>
                </div>
              </div>

              <div style={{ background: 'var(--sb-accent-light)', borderRadius: 'var(--sb-radius)', padding: '16px 18px', border: '1px solid oklch(0.90 0.07 52)' }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <Icon name="zap" size={16} stroke="var(--sb-accent)" />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--sb-accent-dark)', marginBottom: 3 }}>Tip: Add buffer time</div>
                    <div style={{ fontSize: 12, color: 'var(--sb-accent-dark)', opacity: 0.8, lineHeight: 1.5 }}>
                      Set buffer time between bookings in your Settings → Availability.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
