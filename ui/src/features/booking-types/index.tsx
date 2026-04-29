import { useState, useEffect } from '@wordpress/element';
import useForm from '@/hooks/useForm';
import PageHeader from '@/components/molecules/PageHeader';
import Icon from '@/components/atoms/Icon';
import Spinner from '@/components/atoms/Spinner';
import BookingTypeCard, { type BookingType } from './components/BookingTypeCard';
import BookingTypeModal from './components/BookingTypeModal';
import type { PaginatedResponse } from '@/types/api';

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

  const results = data?.results ?? [];
  const lastPage = data?.total && data?.limit ? Math.ceil(data.total / data.limit) : 1;

  return (
    <div className="sb-page">
      <PageHeader
        eyebrow="Services"
        title="Booking Types"
        actions={
          <button type="button" className="sb-btn sb-btn-primary" onClick={openCreate}>
            <Icon name="plus" size={15} /> New Booking Type
          </button>
        }
      />

      {isLoading && results.length === 0 ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
          <Spinner size={28} />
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
      <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 6 }}>No booking types yet</div>
      <div style={{ fontSize: 13.5, color: 'var(--sb-muted)', maxWidth: 320 }}>
        Create your first booking type to start accepting appointments.
      </div>
    </div>
    <button type="button" className="sb-btn sb-btn-primary" onClick={onAdd}>
      <Icon name="plus" size={14} /> Create Booking Type
    </button>
  </div>
);

export default BookingTypes;
