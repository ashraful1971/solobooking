import Spinner from '@/components/atoms/Spinner';

interface SaveRowProps {
  onSave: () => void;
  isLoading?: boolean;
  label?: string;
}

const SaveRow = ({ onSave, isLoading, label = 'Save Changes' }: SaveRowProps) => (
  <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 8 }}>
    <button
      type="button"
      onClick={onSave}
      disabled={isLoading}
      className="sb-btn sb-btn-primary"
      style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
    >
      {isLoading && <Spinner size={14} color="#fff" />}
      {label}
    </button>
  </div>
);

export default SaveRow;
