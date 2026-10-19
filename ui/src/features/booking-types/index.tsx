import { useState, useEffect } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import useForm from '@/hooks/useForm';
import { api } from '@/lib/api';
import { toast } from '@/components/ui/use-toast';
import PageHeader from '@/components/molecules/PageHeader';
import Icon from '@/components/atoms/Icon';
import Skeleton from '@/components/atoms/Skeleton';
import BookingTypeCard, { type BookingType } from './components/BookingTypeCard';
import BookingTypeModal from './components/BookingTypeModal';
import type { PaginatedResponse } from '@/types/api';

const BookingTypeCardSkeleton = () => (
  <div style={{ background: 'var(--sb-card)', borderRadius: 'var(--sb-radius)', boxShadow: 'var(--sb-shadow-sm)', border: '1px solid var(--sb-border)', overflow: 'hidden' }}>
    <Skeleton width="100%" height={4} radius={0} />
    <div style={{ padding: '18px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1, paddingRight: 12 }}>
          <Skeleton width={120} height={14} />
          <Skeleton width="80%" height={11} />
          <Skeleton width="60%" height={11} />
        </div>
        <Skeleton width={36} height={20} radius={99} />
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
        <Skeleton width={58} height={26} radius={6} />
        <Skeleton width={50} height={26} radius={6} />
        <Skeleton width={80} height={26} radius={6} />
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--sb-border)' }}>
        <Skeleton width={60} height={30} radius={8} />
        <Skeleton width={68} height={30} radius={8} style={{ marginLeft: 'auto' }} />
      </div>
    </div>
  </div>
);

const BookingTypes = () => {
  const [modalRecord, setModalRecord] = useState<BookingType | null | 'new'>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const { data, get, destroy, isLoading } = useForm<PaginatedResponse<BookingType> | null>(null);

  useEffect(() => {
    fetchData();
  }, [currentPage]);

  const fetchData = () => get(`booking_types?page=${currentPage}`);

  const openCreate = () => setModalRecord({} as BookingType);
  const openEdit = (type: BookingType) => setModalRecord(type);
  const closeModal = () => setModalRecord(null);

  const handleDelete = (id: number) => destroy(`booking_types/${id}`, { successCallback: fetchData });

  const handleToggleActive = async (type: BookingType) => {
    try {
      await api.put(`booking_types/${type.id}`, { ...type, active: Number(type.active ?? 1) ? 0 : 1 });
      fetchData();
    } catch (e) {
      toast({ variant: 'destructive', title: __("Couldn't update", 'solo-booking'), description: e instanceof Error ? e.message : '' });
    }
  };

  const results = data?.results ?? [];
  const lastPage = data?.total && data?.limit ? Math.ceil(data.total / data.limit) : 1;

  return (
    <div className="sb-page">
      <PageHeader
        eyebrow={__('Services', 'solo-booking')}
        title={__('Booking Types', 'solo-booking')}
        actions={
          <button type="button" className="sb-btn sb-btn-primary" onClick={openCreate}>
            <Icon name="plus" size={15} /> {__('New Booking Type', 'solo-booking')}
          </button>
        }
      />

      {isLoading && results.length === 0 ? (
        <div className="sb-grid-2" style={{ gap: 14 }}>
          {[0,1,2,3].map(i => <BookingTypeCardSkeleton key={i} />)}
        </div>
      ) : results.length === 0 ? (
        <EmptyState onAdd={openCreate} />
      ) : (
        <>
          <div className="sb-grid-2" style={{ gap: 14 }}>
            {results.map((type, i) => (
              <BookingTypeCard
                key={type.id}
                type={type}
                colorIndex={i}
                onEdit={openEdit}
                onDelete={handleDelete}
                onToggleActive={handleToggleActive}
              />
            ))}
          </div>

          {lastPage > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, marginTop: 24 }}>
              {Array.from({ length: lastPage }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    border: '1px solid var(--sb-border)',
                    background: currentPage === page ? 'var(--sb-accent)' : 'var(--sb-card)',
                    color: currentPage === page ? '#fff' : 'var(--sb-text)',
                    fontWeight: 500,
                    fontSize: 13,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  {page}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {modalRecord !== null && (
        <BookingTypeModal
          record={Object.keys(modalRecord as object).length === 0 ? null : modalRecord as BookingType}
          onClose={closeModal}
          onSuccess={fetchData}
        />
      )}
    </div>
  );
};

const EmptyState = ({ onAdd }: { onAdd: () => void }) => (
  <div style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '80px 20px',
    gap: 16,
    textAlign: 'center',
  }}>
    <div style={{ width: 56, height: 56, borderRadius: 14, background: 'var(--sb-accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="list" size={24} stroke="var(--sb-accent)" />
    </div>
    <div>
      <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 6 }}>{__('No booking types yet', 'solo-booking')}</div>
      <div style={{ fontSize: 13.5, color: 'var(--sb-muted)', maxWidth: 320 }}>
        {__('Create your first booking type to start accepting appointments.', 'solo-booking')}
      </div>
    </div>
    <button type="button" className="sb-btn sb-btn-primary" onClick={onAdd}>
      <Icon name="plus" size={14} /> {__('Create Booking Type', 'solo-booking')}
    </button>
  </div>
);

export default BookingTypes;
