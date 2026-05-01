import { useEffect, useState } from "@wordpress/element";
import Icon from "@/components/atoms/Icon";
import Toggle from "@/components/atoms/Toggle";
import {
  compareTimeString,
  convertTo12HourFormat,
  generateTimeSlots,
  getISODateString,
} from "@/lib/utils";

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

const parseDateParts = (dateStr) => {
  if (!dateStr) return { month: '—', day: '—', dow: '—' };
  const d = new Date(dateStr + 'T00:00:00');
  return { month: MONTHS[d.getMonth()], day: d.getDate(), dow: DAYS[d.getDay()] };
};

const defaultEntry = () => ({
  date: getISODateString(new Date()),
  status: true,
  slots: [{ start: '09:00:00', end: '17:00:00' }],
});

const CustomAvailabilityInput = ({ name, value, onChange, minuteInterval = 15 }) => {
  let parsed = value;
  if (parsed && typeof parsed === 'string') parsed = JSON.parse(parsed);

  const [availability, setAvailability] = useState(parsed ?? [defaultEntry()]);
  const timeSlots = generateTimeSlots('00:00:00', '23:59:59', minuteInterval);

  useEffect(() => { onChange(name, availability); }, [availability]);

  const update = (fn) => setAvailability(prev => {
    const next = JSON.parse(JSON.stringify(prev));
    fn(next);
    return next;
  });

  const handleDateChange   = (di, date)         => update(d => { d[di].date = date; });
  const toggleDate         = (di, status)        => update(d => { d[di].status = status; });
  const addSlot            = (di)                => update(d => { d[di].slots.push({ start: '09:00:00', end: '17:00:00' }); });
  const removeSlot         = (di, si)            => update(d => { d[di].slots = d[di].slots.filter((_, i) => i !== si); });
  const removeAvailability = (di)                => update(d => { d.splice(di, 1); });
  const addAvailability    = ()                  => setAvailability(prev => [...prev, defaultEntry()]);
  const handleSlotChange   = (di, si, type, val) => update(d => { d[di].slots[si][type] = val; });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {availability.map((item, di) => {
        const { month, day, dow } = parseDateParts(item.date);
        return (
          <div
            key={di}
            style={{
              display: 'grid',
              gridTemplateColumns: '72px 1fr',
              border: '1px solid var(--sb-border)',
              borderRadius: 12,
              overflow: 'hidden',
              boxShadow: 'var(--sb-shadow-sm)',
              background: 'var(--sb-card)',
            }}
          >
            {/* ── Date tile ── */}
            <div style={{
              position: 'relative',
              background: item.status ? 'var(--sb-accent)' : 'rgba(0,0,0,0.06)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              padding: '14px 4px',
              cursor: 'pointer',
            }}>
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: item.status ? 'rgba(255,255,255,0.7)' : 'var(--sb-muted)' }}>
                {month}
              </span>
              <span style={{ fontSize: 26, fontWeight: 700, lineHeight: 1, color: item.status ? '#fff' : 'var(--sb-text)' }}>
                {day}
              </span>
              <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', color: item.status ? 'rgba(255,255,255,0.55)' : 'var(--sb-subtle)' }}>
                {dow}
              </span>
              {/* Invisible date picker overlay */}
              <input
                type="date"
                value={item.date}
                onChange={e => handleDateChange(di, e.target.value)}
                style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
              />
            </div>

            {/* ── Right panel ── */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {/* Status row */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 14px',
                borderBottom: item.status ? '1px solid var(--sb-border)' : 'none',
                background: 'rgba(0,0,0,0.015)',
              }}>
                <Toggle value={item.status} onChange={val => toggleDate(di, val)} small />
                <span style={{
                  fontSize: 12, fontWeight: 600, flex: 1,
                  color: item.status ? 'var(--sb-green)' : 'var(--sb-red)',
                }}>
                  {item.status ? 'Available' : 'Unavailable'}
                </span>
                <button
                  type="button"
                  onClick={() => removeAvailability(di)}
                  style={{ background: 'none', border: 'none', padding: '4px 6px', cursor: 'pointer', color: 'var(--sb-subtle)', display: 'flex', borderRadius: 6, transition: 'color 0.15s, background 0.15s' }}
                  onMouseEnter={e => { e.currentTarget.style.color = 'var(--sb-red)'; e.currentTarget.style.background = 'var(--sb-red-light)'; }}
                  onMouseLeave={e => { e.currentTarget.style.color = 'var(--sb-subtle)'; e.currentTarget.style.background = 'none'; }}
                >
                  <Icon name="trash" size={13} />
                </button>
              </div>

              {/* Slots */}
              {item.status && (
                <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {item.slots.map((slot, si) => {
                    const endSlots  = timeSlots.filter(t => compareTimeString(t, slot.start).greater());
                    const endValue  = compareTimeString(slot.end, slot.start).greater() ? slot.end : '';
                    const isFirst   = si === 0;
                    return (
                      <div key={si} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <select
                          value={slot.start}
                          onChange={e => handleSlotChange(di, si, 'start', e.target.value)}
                          style={selectStyle}
                        >
                          {timeSlots.map(t => <option key={t} value={t}>{convertTo12HourFormat(t)}</option>)}
                        </select>

                        <span style={{ fontSize: 11, color: 'var(--sb-subtle)', flexShrink: 0 }}>→</span>

                        <select
                          value={endValue}
                          onChange={e => handleSlotChange(di, si, 'end', e.target.value)}
                          style={selectStyle}
                        >
                          {!endValue && <option value="">Select</option>}
                          {endSlots.map(t => <option key={t} value={t}>{convertTo12HourFormat(t)}</option>)}
                          <option value="23:59:59">{convertTo12HourFormat('23:59:59')}</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => isFirst ? addSlot(di) : removeSlot(di, si)}
                          style={{
                            flexShrink: 0,
                            width: 28, height: 28,
                            borderRadius: 7,
                            border: 'none',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: isFirst ? 'var(--sb-accent-light)' : 'var(--sb-red-light)',
                            color: isFirst ? 'var(--sb-accent)' : 'var(--sb-red)',
                          }}
                        >
                          <Icon name={isFirst ? 'plus' : 'trash'} size={12} stroke={isFirst ? 'var(--sb-accent)' : 'var(--sb-red)'} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* Add date */}
      <button
        type="button"
        onClick={addAvailability}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
          width: '100%', padding: '9px',
          border: '1.5px dashed var(--sb-border)',
          borderRadius: 10,
          background: 'transparent',
          color: 'var(--sb-muted)',
          fontSize: 13, fontWeight: 500,
          cursor: 'pointer', fontFamily: 'inherit',
          transition: 'border-color 0.15s, color 0.15s',
        }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--sb-accent)'; e.currentTarget.style.color = 'var(--sb-accent)'; }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--sb-border)'; e.currentTarget.style.color = 'var(--sb-muted)'; }}
      >
        <Icon name="plus" size={13} /> Add Date
      </button>
    </div>
  );
};

const selectStyle = {
  flex: 1,
  fontSize: 12.5,
  padding: '6px 8px',
  borderRadius: 7,
  border: '1px solid var(--sb-border)',
  background: 'var(--sb-bg)',
  color: 'var(--sb-text)',
  outline: 'none',
  fontFamily: 'inherit',
  cursor: 'pointer',
  minWidth: 0,
};

export default CustomAvailabilityInput;
