// Local sample calendar shared by all six concept pages.
// A date index counts days from Dec 1, 2026. Times are business-local minutes.
const todayIndex = 16;
const day = (n) => new Date(2026, 11, n, 12);
const dayText = (n, opts) => day(n).toLocaleDateString('en-US', opts);
const format = (n) => dayText(n, { weekday: 'short', month: 'short', day: 'numeric' });
const isoDay = (n) =>
  dayText(n, { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(
    /(\d+)\/(\d+)\/(\d+)/,
    '$3-$1-$2',
  );
const dateIndex = (iso) => 1 + Math.round((Date.parse(iso) - Date.UTC(2026, 11, 1)) / 86400000);
const when = (t) =>
  (Math.floor(t / 60) % 12 || 12) + ':' + String(t % 60).padStart(2, '0') + (t < 720 ? ' AM' : ' PM');
const init = (name) => name.trim().split(/\s+/).slice(0, 2).map(tileInitial).join('');
const openDay = (n) => windowsOn(n).length > 0;
const weekOf = (n) => n - ((day(n).getDay() + 6) % 7);
const chronological = (a, b) => a.day - b.day || a.start - b.start;
const holdsTime = (b) => b.status === 'approved' || b.status === 'pending';
const titleOf = (b) => serviceById(b.booking_type_id)?.name || b.booking_type;
const hasBookings = (s) => Boolean(s.bookings_count) || visits.some((b) => b.booking_type_id === s.id);
const bookingStore = storePrefix + '-appointments';
const seed = [
  [
    16,
    570,
    1,
    'Jordan Ellis',
    'mist',
    'approved',
    'paid',
    'Let’s go over the launch plan and choose the next three priorities.',
  ],
  [16, 660, 2, 'Ava Lee', 'lilac'],
  [
    16,
    780,
    3,
    'Oliver Grant',
    'aqua',
    'approved',
    'unpaid',
    'Review the mobile layout for the new shop.',
  ],
  [16, 900, 4, 'Sofia Reyes', 'rose'],
  [
    17,
    600,
    1,
    'Noah Smith',
    'honey',
    'pending',
    'unpaid',
    'First session. I’d like to plan a new portfolio.',
  ],
  [17, 810, 4, 'Amelia Stone', 'rose'],
  [18, 600, 2, 'Liam Patel', 'aqua'],
  [21, 720, 3, 'Mila Costa', 'mist', 'approved', 'paid'],
  [23, 660, 4, 'Finn Kelly', 'lilac'],
  [29, 810, 2, 'Owen Chen', 'rose'],
  [14, 570, 3, 'Leo Reed', 'mist', 'approved', 'paid'],
  [14, 720, 4, 'Ivy Hill', 'lilac'],
  [14, 870, 1, 'Riley Young', 'rose', 'approved', 'paid'],
  [15, 630, 2, 'Mia Chen', 'aqua'],
  [15, 810, 3, 'Elena West', 'honey', 'approved', 'paid'],
  [15, 900, 4, 'Eli Green', 'mist', 'cancelled'],
  [11, 570, 2, 'Nina Lane', 'rose', 'rejected'],
  [11, 750, 1, 'Daniel Park', 'lilac', 'expired'],
  [10, 600, 2, 'Nia Davis', 'lilac'],
  [10, 810, 1, 'Nora Bell', 'aqua', 'approved', 'paid'],
];
function exampleVisits() {
  return seed.map(
    ([day, start, booking_type_id, name, color, status = 'approved', payment, description = ''], i) => {
      const s = samples.find((item) => item.id === booking_type_id);
      return {
        id: i + 1,
        day,
        start,
        booking_type_id,
        name,
        color,
        status,
        description,
        email: name.toLowerCase().replace(' ', '.') + '@example.com',
        phone: '+1 202 555 01' + String(i).padStart(2, '0'),
        booking_type: s.name,
        minutes: s.duration,
        buffer: s.buffer_time,
        amount: s.price,
        payment: payment
          ? {
              amount: deposit(s),
              method: payment === 'paid' ? 'stripe' : 'cash',
              status: payment === 'paid' ? 'completed' : 'pending',
            }
          : null,
      };
    },
  );
}
// Earlier sample visits make returning clients visible without changing the current week.
// Negative IDs precede the existing fixtures and preserve the newest contact information.
function earlierVisits() {
  const original = exampleVisits();
  return [
    [1, 7, 1],
    [3, 8, 3],
    [4, 4, 4],
    [6, 3, 1],
    [8, 2, 3],
    [1, -4, 3],
    [7, -5, 2],
    [3, -6, 1],
    [4, -12, 1],
    [1, -13, 2],
    [11, -18, 1],
    [15, -19, 3],
    [6, -26, 2],
    [3, -27, 2],
  ].map(([client, day, service], i) => {
    const s = samples.find((x) => x.id === service);
    return {
      ...original[client - 1],
      id: -i - 1,
      day,
      start: [600, 810, 720][i % 3],
      booking_type_id: service,
      booking_type: s.name,
      amount: s.price,
      minutes: s.duration,
      buffer: s.buffer_time,
      status: 'approved',
      description: '',
      payment: s.price
        ? { amount: s.price, method: i % 2 ? 'cash' : 'stripe', status: 'completed' }
        : null,
    };
  });
}
// Sample payment dates are separate from appointment dates. A deposit can arrive
// well before a session, and rescheduling should leave the receipt intact.
const fixturePayments = {
  1: [16, 520],
  3: [16, 493],
  5: [15, 846],
  8: [15, 940],
  11: [13, 674],
  13: [11, 1025],
  15: [14, 716],
  16: [12, 858],
  18: [10, 719],
  20: [9, 635],
};
function attachPaymentDetails(records) {
  for (const b of records) {
    if (!b.payment && b.id === 16 && b.status === 'cancelled')
      b.payment = { amount: b.amount, method: 'stripe', status: 'refunded' };
    if (!b.payment && b.id === 18 && b.status === 'expired')
      b.payment = { amount: 3000, method: 'stripe', status: 'rejected' };
    const p = b.payment;
    if (!p || p.createdDay != null) continue;
    if (b.id === 13) p.method = 'cash';
    const [date, time] = fixturePayments[b.id] || [
      Math.min(todayIndex, b.day),
      b.day > todayIndex ? 540 : b.start,
    ];
    p.createdDay = date;
    p.createdTime = time;
    if (p.status === 'completed' && b.id > 0 && p.method === 'cash' && [3, 5].includes(b.id)) {
      p.paidDay = todayIndex;
      p.paidTime = 555;
    }
  }
  return records;
}
const paymentDay = (p) => p.paidDay ?? p.createdDay;
const paymentTime = (p) => p.paidTime ?? p.createdTime;
const receivedCents = (p) =>
  p?.status === 'completed' ? Math.max(0, p.amount - (p.refundedCents || 0)) : 0;
function readVisits() {
  if (startingEmpty) {
    try {
      return JSON.parse(sessionStorage.getItem(bookingStore)) || [];
    } catch {
      return [];
    }
  }
  return attachPaymentDetails(readStoredVisits());
}
function readStoredVisits() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(bookingStore));
    if (saved && sessionStorage.getItem(bookingStore + '-history')) return saved;
    return [...(saved ?? (demo === 'quiet' ? [] : exampleVisits())), ...earlierVisits()];
  } catch {
    return [...exampleVisits(), ...earlierVisits()];
  }
}
let visits = readVisits();
function storeVisits() {
  try {
    sessionStorage.setItem(bookingStore, JSON.stringify(visits));
    sessionStorage.setItem(bookingStore + '-history', '1');
    return true;
  } catch {
    return false;
  }
}
// Preserve the sample clock while moving between pages in this tab.
const minuteMs = options.get('preview') === 'live' ? 1000 : 60000;
const internalVisit = [
  'index.html',
  'services.html',
  'bookings.html',
  'clients.html',
  'payments.html',
  'settings.html',
  './',
].some((page) => document.referrer.split('?')[0] === new URL(page, location.href).href);
function resumeDay() {
  try {
    return internalVisit ? JSON.parse(sessionStorage.getItem(storePrefix + '-day')) : null;
  } catch {
    return null;
  }
}
const resume = resumeDay();
const openedAt = resume?.openedAt ?? Date.now() - (demo === 'active' ? 30 * minuteMs : 0);
const elapsed = () => Math.max(0, Date.now() - openedAt);
const sampleMinute = () => Math.min(1439, 555 + Math.floor(elapsed() / minuteMs));
const upcoming = (b) =>
  b.day > todayIndex || (b.day === todayIndex && b.start + b.minutes > sampleMinute());
function rememberDay(extra = {}) {
  if (document.querySelector("#solo-booking")) return;
  try {
    sessionStorage.setItem(storePrefix + '-day', JSON.stringify({ ...resume, openedAt, ...extra }));
  } catch {}
}
rememberDay();
window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    // A visit via Back may restore a page built before an edit.
    if (
      JSON.stringify(readPrefs()) !== JSON.stringify(owner) ||
      JSON.stringify(readVisits()) !== JSON.stringify(visits) ||
      JSON.stringify(readServices()) !== JSON.stringify(services)
    )
      location.reload();
  }
});

const statuses = {
  approved: 'Confirmed',
  pending: 'Pending',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
  expired: 'Expired',
};
const badgeFor = (b) =>
  '<span class="badge ' +
  (b.status === 'approved' ? 'green' : b.status === 'pending' ? 'amber' : 'ended') +
  '">' +
  statuses[b.status] +
  '</span>';
const avatarFor = (b) =>
  '<span aria-hidden="true" class="av ' + b.color + '">' + escapeText(init(b.name)) + '</span>';

function downloadRows(data, kind) {
  const cell = (value) => {
    const text = String(value);
    return '"' + (/^[\s]*[=+@-]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"';
  };
  const a = document.createElement('a');
  a.download = 'solo-' + kind + '-' + isoDay(todayIndex) + '.csv';
  a.href = URL.createObjectURL(
    new Blob(['\ufeff' + data.map((r) => r.map(cell).join(',')).join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
