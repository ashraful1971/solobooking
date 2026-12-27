// Coast 8 sample options. Values belong only to this tab. Stripe values are never stored.
const optionStore = storePrefix + '-options';
const defaultPrefs = {
  form_design: 'coast',
  name: 'Maya Bennett',
  business_name: 'Bennett Design Studio',
  admin_email: 'maya@example.com',
  bio: 'I’m Maya, an independent web designer. I help small businesses build thoughtful, easy-to-use websites.',
  business_timezone: 'America/New_York',
  currency: 'USD',
  accept_cash: true,
  cardReady: !demo, // Both payment choices are available in the V8 sample business.
  availability: Array.from({ length: 7 }, (_, i) => (i < 5 ? [[540, 1020]] : [])),
  exceptions: [],
  min_notice: '1',
  max_advance: '30',
  buffer_after: '0',
  allow_customer_cancel: true,
  cancel_cutoff_hours: '24',
  notif_new_booking: true,
  reply_to_email: '',
  reminder_hours: '24',
  success_message: 'Thank you! Your booking is confirmed.',
  redirect_url: '',
  ...Object.fromEntries(
    ['confirmation', 'reminder', 'reschedule', 'cancellation'].flatMap((kind) =>
      ['subject', 'message'].map((field) => ['email_' + kind + '_' + field, '']),
    ),
  ),
};
if (demo === 'start' || demo === 'blank') {
  defaultPrefs.availability = Array.from({ length: 7 }, () => []);
  defaultPrefs.bio = '';
  defaultPrefs.business_name = '';
}
if (demo === 'blocked') defaultPrefs.accept_cash = false;
function readPrefs() {
  try {
    return { ...defaultPrefs, ...JSON.parse(sessionStorage.getItem(optionStore)) };
  } catch {
    return defaultPrefs;
  }
}
const owner = readPrefs();
const firstName = () => owner.name.trim().split(/\s+/)[0] || 'there';
const moneyIn = (amount, currency) =>
  (amount / 100).toLocaleString('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: amount % 100 ? 2 : 0,
  });
const defaultBuffer = (service) => service.buffer_time || Number(owner.buffer_after);
// Work in business-local wall time on the fixed demo calendar. Custom hours replace
// regular hours for one date. Time off subtracts from the remaining intervals.
function windowsOn(n, prefs = owner) {
  const overrides = prefs.exceptions.filter((x) => x.date === isoDay(n));
  const custom = overrides.filter((x) => x.type === 'open').map((x) => [x.start, x.end]);
  const ranges = custom.length ? custom : prefs.availability[(day(n).getDay() + 6) % 7];
  let slots = [];
  for (const [a, b] of [...ranges].sort((x, y) => x[0] - y[0])) {
    const last = slots.at(-1);
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else slots.push([a, b]);
  }
  for (const x of overrides.filter((item) => item.type === 'block')) {
    slots = slots.flatMap(([a, b]) =>
      [
        [a, Math.min(b, x.start)],
        [Math.max(a, x.end), b],
      ].filter(([l, r]) => l < r),
    );
  }
  return slots;
}
const withinHours = (n, t, length) =>
  Number.isFinite(n) &&
  n <= todayIndex + Number(owner.max_advance) &&
  (n - todayIndex) * 1440 + t >= sampleMinute() + Number(owner.min_notice) * 60 &&
  windowsOn(n).some(([a, b]) => t >= a && t + length <= b);
const localTime = (t) => (t === 1440 ? 'Midnight' : when(t));
const hoursText = (slots) =>
  slots.map(([a, b]) => localTime(a) + ' – ' + localTime(b)).join(', ') || 'Closed';
