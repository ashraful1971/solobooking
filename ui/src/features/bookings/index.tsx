import { useState, useEffect } from '@wordpress/element';
import useForm from '@/hooks/useForm';
import PageHeader from '@/components/molecules/PageHeader';
import TabBar from '@/components/molecules/TabBar';
import Avatar from '@/components/atoms/Avatar';
import Badge from '@/components/atoms/Badge';
import Icon from '@/components/atoms/Icon';
import Skeleton from '@/components/atoms/Skeleton';
import BookingDrawer, { type Booking } from './components/BookingDrawer';
import { convertTo12HourFormat, prettyDate } from '@/lib/utils';
import { formatMoney } from '@/lib/money';
import type { PaginatedResponse } from '@/types/api';

const STATUS_TABS = [
  { key: 'all',       label: 'All'       },
  { key: 'approved',  label: 'Confirmed' },
  { key: 'pending',   label: 'Pending'   },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'rejected',  label: 'Rejected'  },
];

const TABLE_COLS = '2fr 1.5fr 1.2fr 0.8fr 0.9fr 80px';
const MIN_TABLE_WIDTH = 640;

const BookingRowSkeleton = () => (
  <div style={{ display: 'grid', gridTemplateColumns: TABLE_COLS, padding: '14px 20px', borderBottom: '1px solid var(--sb-border)', alignItems: 'center' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <Skeleton width={30} height={30} radius={15} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <Skeleton width={100} height={12} />
        <Skeleton width={72} height={10} />
      </div>
    </div>
    <Skeleton width={90} height={12} />
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <Skeleton width={72} height={12} />
      <Skeleton width={52} height={10} />
    </div>
    <Skeleton width={40} height={13} />
    <Skeleton width={64} height={22} radius={99} />
    <Skeleton width={32} height={28} radius={6} />
  </div>
);

const Bookings = () => {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Booking | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const { data, get, destroy, isLoading } = useForm<PaginatedResponse<Booking> | null>(null);

  useEffect(() => {
    fetchData();
  }, [currentPage]);

  const fetchData = () => get(`bookings?page=${currentPage}`);

  const handleDelete = (id: number) => destroy(`bookings/${id}`, { successCallback: fetchData });

  const results = data?.results ?? [];
  const lastPage = data?.total && data?.limit ? Math.ceil(data.total / data.limit) : 1;

  const filtered = results.filter(b => {
    if (filter !== 'all' && b.status !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      const matchName = b.name?.toLowerCase().includes(q);
      const matchType = (b.booking_type as string)?.toLowerCase().includes(q);
      if (!matchName && !matchType) return false;
    }
    return true;
  });

  const tabsWithCounts = STATUS_TABS.map(t => ({
    ...t,
    count: t.key === 'all' ? results.length : results.filter(b => b.status === t.key).length,
  }));

  return (
    <div className="sb-page" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <PageHeader
        eyebrow="Manage"
        title="Bookings"
        actions={
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'var(--sb-card)',
            border: '1px solid var(--sb-border)',
            borderRadius: 9,
            padding: '8px 14px',
            boxShadow: 'var(--sb-shadow-sm)',
          }}>
            <Icon name="search" size={14} stroke="var(--sb-muted)" />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
              placeholder="Search bookings…"
              style={{ border: 'none', background: 'none', outline: 'none', fontSize: 13.5, color: 'var(--sb-text)', width: 180, fontFamily: 'inherit' }}
            />
          </div>
        }
      />

      <div className="sb-tabbar-wrap">
        <TabBar tabs={tabsWithCounts} active={filter} onChange={(k: string) => { setFilter(k); setCurrentPage(1); }} />
      </div>

      {/* Table card */}
      <div style={{ background: 'var(--sb-card)', borderRadius: 'var(--sb-radius)', boxShadow: 'var(--sb-shadow-sm)', border: '1px solid var(--sb-border)', overflow: 'hidden' }}>
        <div className="sb-table-scroll">
          <div style={{ minWidth: MIN_TABLE_WIDTH }}>
            {/* Table header */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: TABLE_COLS,
              padding: '11px 20px',
              borderBottom: '1px solid var(--sb-border)',
              background: 'rgba(0,0,0,0.02)',
            }}>
              {['Client', 'Service', 'Date & Time', 'Amount', 'Status', ''].map(h => (
                <span key={h} style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--sb-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {h}
                </span>
              ))}
            </div>

            {/* Rows */}
            {isLoading && filtered.length === 0 ? (
              [0,1,2,3,4,5].map(i => <BookingRowSkeleton key={i} />)
            ) : filtered.length === 0 ? (
              <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--sb-muted)', fontSize: 14 }}>
                No bookings found
              </div>
            ) : (
              filtered.map((b, i) => (
                <div
                  key={b.id}
                  onClick={() => setSelected(b)}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: TABLE_COLS,
                    padding: '14px 20px',
                    borderBottom: i < filtered.length - 1 ? '1px solid var(--sb-border)' : 'none',
                    cursor: 'pointer',
                    transition: 'background 0.12s',
                    alignItems: 'center',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = 'rgba(0,0,0,0.015)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = ''; }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Avatar name={b.name} size={30} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 500, fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {b.name}
                      </div>
                      {b.email && (
                        <div style={{ fontSize: 11.5, color: 'var(--sb-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {b.email as string}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ fontSize: 13, color: 'var(--sb-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {b.booking_type as string ?? `Type #${b.booking_type_id}`}
                  </div>

                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{prettyDate(b.start_local.substring(0, 10))}</div>
                    <div style={{ fontSize: 12, color: 'var(--sb-muted)' }}>{convertTo12HourFormat(b.start_local.substring(11, 19))}</div>
                  </div>

                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{formatMoney(Number(b.amount ?? 0))}</div>

                  <div><Badge status={b.status} /></div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setSelected(b); }}
                      style={{ background: 'none', border: '1px solid var(--sb-border)', borderRadius: 6, padding: '5px 8px', color: 'var(--sb-muted)', cursor: 'pointer', display: 'flex' }}
                    >
                      <Icon name="edit" size={13} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Pagination */}
        {lastPage > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, padding: '12px 20px', borderTop: '1px solid var(--sb-border)' }}>
            {Array.from({ length: lastPage }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                style={{
                  width: 32, height: 32, borderRadius: 8,
                  border: '1px solid var(--sb-border)',
                  background: currentPage === page ? 'var(--sb-accent)' : 'var(--sb-card)',
                  color: currentPage === page ? '#fff' : 'var(--sb-text)',
                  fontWeight: 500, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit',
                }}
              >
                {page}
              </button>
            ))}
          </div>
        )}
      </div>

      <BookingDrawer
        booking={selected}
        onClose={() => setSelected(null)}
        onSuccess={fetchData}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default Bookings;
