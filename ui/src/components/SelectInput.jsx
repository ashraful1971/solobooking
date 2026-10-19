import { __ } from "@wordpress/i18n";

const SelectInput = ({ label, name, value, options, onChange }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
    {label && (
      <label style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--sb-muted)' }}>
        {label}
      </label>
    )}
    <select
      className="sb-input"
      name={name}
      value={value !== undefined && value !== null ? String(value) : ''}
      onChange={e => onChange(name, e.target.value)}
    >
      <option value="">{__("Select", "solo-booking")}</option>
      {options?.map(o => (
        <option key={o.id} value={String(o.id)}>{o.name}</option>
      ))}
    </select>
  </div>
);

export default SelectInput;
