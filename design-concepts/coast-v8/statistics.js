// The preview date is December 16, 2026. The live plugin currently reports seven days.
const asISO = (n) => day(n).toLocaleDateString('sv-SE');
const shortDate = (n) => day(n).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const dateKey = (iso) => Math.round((new Date(iso + 'T12:00:00') - day(0)) / 86400000);
const firstDay = dateKey('2026-01-01');
const lastDay = 16;
const periods = {
  week: ['Last 7 days', 10, 16],
  rolling: ['Last 30 days', -13, 16],
  month: ['This month', 1, 16],
  previous: ['Last month', -29, 0],
  custom: ['Custom dates', 1, 16],
};
const money = (n) => dollars(Math.round(n * 100));
function dateSpan(a, b) {
  if (a === b) return shortDate(a);
  return (
    shortDate(a) + ' – ' + (day(a).getMonth() === day(b).getMonth() ? day(b).getDate() : shortDate(b))
  );
}
function sample(n) {
  // Fixed values keep the demo consistent when ranges overlap.
  const lastWeek = [2, 4, 1, 2, 3, 4, 2];
  const hash = Math.abs(Math.sin(n * 88.01 + 123) * 14983.41);
  const count = day(n).getDay() === 0 ? 0 : Math.floor(hash % 5) + 1;
  const bookings = startingEmpty
    ? visits.filter((b) => (b.createdDay ?? todayIndex) === n).length
    : lastWeek[n - 10] ?? count;
  const paid =
    visits.reduce(
      (sum, b) => sum + (b.payment && paymentDay(b.payment) === n ? receivedCents(b.payment) : 0),
      0,
    ) / 100;
  return { n, bookings, paid };
}
const total = (rows, key) => rows.reduce((s, r) => s + r[key], 0);
let selected = 'week',
  rows = [],
  groups = [];
function toggleRange(open, restore = false) {
  const picker = $('#ranges');
  picker.hidden = !open;
  $('#week-title').setAttribute('aria-expanded', String(open));
  if (open) {
    const box = $('#week-title').getBoundingClientRect();
    picker.classList.toggle(
      'above',
      innerHeight - box.bottom < picker.offsetHeight + 24 && box.top > picker.offsetHeight + 42,
    );
    picker.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  } else if (restore) $('#week-title').focus({ preventScroll: true });
}
function choosePeriod(key) {
  toggleRange(false, true);
  if (key !== 'custom') {
    selectRange(key);
    return;
  }
  const [, start, end] = periods[selected];
  const input = (label, id, value) =>
    '<label>' +
    label +
    '<input type="date" id="' +
    id +
    '" value="' +
    asISO(value) +
    '" min="' +
    asISO(firstDay) +
    '" max="' +
    asISO(lastDay) +
    '" required></label>';
  modal(
    'Custom dates',
    '<form id="date-form">' +
      input('From', 'range-from', start) +
      input('Through', 'range-to', end) +
      '<small>Demo data covers Jan 1 – Dec 16, 2026.</small><button type="submit" class="primary">Apply dates</button></form>',
  );
  const form = $('#date-form');
  const from = $('#range-from'),
    to = $('#range-to');
  form.oninput = () => {
    to.setCustomValidity(
      from.value && to.value && from.value > to.value
        ? 'Choose an end date on or after the start date.'
        : '',
    );
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    periods.custom = ['Custom dates', dateKey(from.value), dateKey(to.value)];
    dialog.close();
    selectRange(key);
  };
}
function selectRange(key) {
  selected = key;
  document.querySelector('#stats .period').classList.toggle('has-custom-dates', key === 'custom');
  const [name, a, b] = periods[key];
  const dates = dateSpan(a, b);
  rows = Array.from({ length: b - a + 1 }, (_, i) => sample(i + a));
  $('#ranges').innerHTML = Object.entries(periods)
    .map(
      ([value, [label]]) =>
        '<button aria-pressed="' +
        (value === key) +
        '" data-do="period-' +
        value +
        '">' +
        label +
        (key === value ? icon('check') : '') +
        '</button>',
    )
    .join('');
  $('#period-name').textContent = name;
  $('#week-title').setAttribute('aria-label', 'Statistics range, ' + name + ', ' + dates);
  $('#period-dates').textContent = dates;
  $('#new-count').textContent = total(rows, 'bookings');
  $('#received').textContent = money(total(rows, 'paid'));
  $('#stats [data-do=breakdown]').setAttribute('aria-label', 'View daily breakdown, ' + dates);
  const bucketCount = Math.min(rows.length, 8);
  groups = Array.from({ length: bucketCount }, (_, i) => {
    const chunk = rows.slice(
      Math.floor((i * rows.length) / bucketCount),
      Math.floor(((i + 1) * rows.length) / bucketCount),
    );
    return {
      label: dateSpan(chunk[0].n, chunk.at(-1).n),
      bookings: total(chunk, 'bookings'),
      paid: total(chunk, 'paid'),
    };
  });
  drawCharts();
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    for (const param of ['range', 'from', 'to']) url.searchParams.delete(param);
    if (key !== 'week') url.searchParams.set('range', key);
    if (key === 'custom') {
      url.searchParams.set('from', asISO(a));
      url.searchParams.set('to', asISO(b));
    }
    history.replaceState(null, '', url);
    updateLinks(url.searchParams);
  }
}
function drawCharts() {
  const maxCount = Math.max(...groups.map((d) => d.bookings), 1);
  const peak = Math.max(...groups.map((d) => d.paid), 1);
  $('#stats').classList.toggle('single-day', groups.length === 1);
  $('#book-bars').innerHTML = groups
    .map((d) => '<i style="height:' + (100 * d.bookings) / maxCount + '%"></i>')
    .join('');
  const step = 90 / Math.max(1, groups.length - 1);
  const points = groups.map((d, i) => [i * step, 32 - (d.paid * 29) / peak]);
  const line = points
    .map(([x, y], i) =>
      i
        ? 'C' +
          (x - step / 2) +
          ' ' +
          points[i - 1][1] +
          ' ' +
          (x - step / 2) +
          ' ' +
          y +
          ' ' +
          x +
          ' ' +
          y
        : 'M' + x + ' ' + y,
    )
    .join(' ');
  $('#pay-chart').innerHTML =
    '<svg viewBox="-4 -1 98 38" width="100%" height="100%"><defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#358270" stop-opacity=".2"/><stop offset="1" stop-color="#358270" stop-opacity=".01"/></linearGradient></defs><path d="' +
    line +
    'V36H0Z" fill="url(#fade)"/><path d="' +
    line +
    '" fill="none" stroke="#2a7765" stroke-width="2" stroke-linecap="round"/>' +
    points.map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="2.7" fill="#2a7765"/>').join('') +
    '</svg>';
}
function showBreakdown() {
  const [title, start, end] = periods[selected];
  modal(
    title,
    '<p>' +
      dateSpan(start, end) +
      ', 2026</p><div class="table-wrap" tabindex="0"><table class="report"><thead><tr><th scope="col">Day</th><th scope="col">New bookings</th><th scope="col">Received</th></tr></thead><tbody>' +
      rows
        .map(
          (d) =>
            '<tr><th scope="row">' +
            format(d.n) +
            '</th><td>' +
            d.bookings +
            '</td><td>' +
            money(d.paid) +
            '</td></tr>',
        )
        .join('') +
      '</tbody><tfoot><tr><th scope="row">Total</th><td>' +
      total(rows, 'bookings') +
      '</td><td>' +
      money(total(rows, 'paid')) +
      '</td></tr></tfoot></table></div><small>Bookings count when created. Payments count when received, after refunds.</small>',
  );
}
for (const chart of document.querySelectorAll('.micro')) {
  chart.addEventListener('pointermove', (e) => {
    const box = chart.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const index = Math.max(
      0,
      Math.min(
        groups.length - 1,
        chart.id === 'book-bars' ? Math.floor(x * groups.length) : Math.round(x * (groups.length - 1)),
      ),
    );
    const group = groups[index];
    for (const set of ['#book-bars i', '#pay-chart circle'])
      document.querySelectorAll(set).forEach((el, i) => el.classList.toggle('selected', index === i));
    showTip(
      chart,
      '<b>' +
        group.label +
        '</b><br>' +
        group.bookings +
        (group.bookings === 1 ? ' booking' : ' bookings') +
        ' · ' +
        money(group.paid),
      box.left + (box.width * (index + 0.5)) / groups.length,
    );
  });
  chart.addEventListener('pointerleave', () => {
    dismissTip();
    document.querySelectorAll('.micro .selected').forEach((node) => node.classList.remove('selected'));
  });
  chart.addEventListener('click', () => {
    dismissTip();
    showBreakdown();
  });
}
for (const type of ['click', 'focusin'])
  document.addEventListener(type, (e) => {
    if (!e.target.closest('.period')) toggleRange(false);
  });
document.addEventListener('keydown', (e) => {
  if ($('#ranges').hidden) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    toggleRange(false, true);
  }
  if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault();
    const list = [...document.querySelectorAll('#ranges button')];
    list[
      (list.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1) + list.length) %
        list.length
    ].focus();
  }
});
let initial = options.get('range');
if (initial === 'custom') {
  const a = dateKey(options.get('from')),
    b = dateKey(options.get('to'));
  if (firstDay <= a && a <= b && b <= lastDay) periods.custom = ['Custom dates', a, b];
  else initial = 'week';
}
selectRange(Object.hasOwn(periods, initial) ? initial : 'week');
