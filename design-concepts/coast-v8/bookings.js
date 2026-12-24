const weekStart = weekOf(todayIndex);
let week = weekStart,
  page = 0,
  view = entryHash === '#all' ? 'all' : 'upcoming';
const perPage = 6;
const serviceField = $('#service-filter'),
  statusField = $('#status-filter'),
  dateField = $('#date-filter'),
  query = $('#query');
for (const s of services) serviceField.add(new Option(s.name, s.id));
for (const [key, label] of Object.entries(statuses)) statusField.add(new Option(label, key));
const listForView = () => {
  const q = query.value.trim().toLocaleLowerCase();
  return visits
    .filter((b) => {
      if (view === 'upcoming' && (!upcoming(b) || !holdsTime(b))) return false;
      if (view === 'pending' && b.status !== 'pending') return false;
      if (view === 'past' && upcoming(b)) return false;
      if (statusField.value && statusField.value !== b.status) return false;
      if (serviceField.value && +serviceField.value !== b.booking_type_id) return false;
      if (dateField.value && dateIndex(dateField.value) !== b.day) return false;
      return [b.name, b.email, b.phone, titleOf(b)].some((text) => text.toLocaleLowerCase().includes(q));
    })
    .sort((a, b) => {
      // Put the next appointment first and keep past records in reverse order.
      if (view === 'past') return chronological(b, a);
      if (view === 'all') {
        if (upcoming(a) !== upcoming(b)) return upcoming(a) ? -1 : 1;
        if (!upcoming(a)) return chronological(b, a);
      }
      return chronological(a, b);
    });
};
function resetList(next = 'upcoming') {
  page = 0;
  view = next;
  query.value = statusField.value = serviceField.value = dateField.value = '';
}
function applyDay(n) {
  resetList('all');
  dateField.value = isoDay(n);
  week = weekOf(n);
  renderBookings();
}
function listRow(b) {
  return `<button class="visit-row" data-booking="${b.id}" data-do="detail">
 <span class="visit-time">${when(b.start)}<small>${b.minutes} min</small></span>
 ${avatarFor(b)}<span class="visit-label"><b>${escapeText(b.name)}</b><small>${escapeText(
   titleOf(b),
 )}</small></span>
 ${badgeFor(b)}<span class="cost">${priceLabel(b.amount)}</span>${icon('right')}</button>`;
}
function renderList() {
  const result = listForView(),
    total = result.length;
  page = Math.min(page, Math.max(0, Math.ceil(total / perPage) - 1));
  const start = page * perPage;
  const rows = result.slice(start, start + perPage);
  const pending = visits.filter((b) => b.status === 'pending').length;
  $('#pending-count').textContent = pending;
  $('#pending-count').hidden = !pending;
  const current = visits.filter(holdsTime);
  $('#summary').textContent =
    current.filter(upcoming).length +
    ' upcoming · ' +
    current.filter((b) => b.day === todayIndex).length +
    ' today';
  for (const btn of document.querySelectorAll('[data-view]'))
    btn.setAttribute('aria-pressed', String(btn.dataset.view === view));
  const chip = (key, text) =>
    '<button class="chip" data-remove="' +
    key +
    '" aria-label="Remove ' +
    escapeText(text) +
    ' filter">' +
    escapeText(text) +
    icon('x') +
    '</button>';
  $('#applied').innerHTML =
    (dateField.value ? chip('date', format(dateIndex(dateField.value))) : '') +
    (serviceField.value ? chip('service', serviceField.selectedOptions[0].text) : '') +
    (statusField.value ? chip('status', statuses[statusField.value]) : '');
  $('#applied').hidden = !$('#filter-box').hidden || !$('#applied').childElementCount;
  $('[data-do=filters]').classList.toggle('filtered', !!$('#applied').childElementCount);
  let html = '',
    previous = null;
  for (const b of rows) {
    if (b.day !== previous) {
      const head =
        b.day === 16
          ? 'Today'
          : b.day === 17
          ? 'Tomorrow'
          : b.day === 15
          ? 'Yesterday'
          : dayText(b.day, { weekday: 'long' });
      const sub = dayText(b.day, {
        month: 'short',
        day: 'numeric',
        ...(day(b.day).getFullYear() !== 2026 ? { year: 'numeric' } : {}),
      });
      html += '<div class="date-heading"><h2>' + head + '</h2><span>' + sub + '</span></div>';
      previous = b.day;
    }
    html += listRow(b);
  }
  if (!total) {
    const n = dateIndex(dateField.value);
    const freeDay = dateField.value && !query.value && !statusField.value && !serviceField.value;
    const clearQueue = view === 'pending' && !pending;
    const bookable = freeDay && n >= todayIndex && openDay(n);
    html = `<div class="empty"><h2>${
      freeDay
        ? openDay(n)
          ? 'No bookings on ' + format(n)
          : 'Closed on ' + format(n)
        : clearQueue
        ? 'All caught up'
        : 'No matching bookings'
    }</h2>
    <p>${
      freeDay
        ? 'Choose another day or return to your agenda.'
        : clearQueue
        ? 'There are no pending bookings.'
        : 'Try another name or clear the filters.'
    }</p>
    <button data-do="reset">${freeDay || clearQueue ? 'Back to upcoming' : 'Clear filters'}</button>${
      bookable ? ' <button class="primary" data-do="new">New booking</button>' : ''
    }</div>`;
  }
  $('#itinerary').innerHTML = html;
  $('#paging').hidden = !total;
  $('#page-count').textContent =
    total > perPage
      ? start + 1 + '–' + (start + rows.length) + ' of ' + total + ' bookings'
      : total + ' booking' + (total === 1 ? '' : 's');
  $('#paging .actions').hidden = total <= perPage;
  $('#page-no').textContent = page + 1 + ' / ' + Math.ceil(total / perPage);
  $('[data-do=back]').disabled = !page;
  $('[data-do=more]').disabled = start + perPage >= total;
  $('[data-do=export]').disabled = !total;
}
function weekRow(n, items, startHour, span) {
  const entries = items.filter((b) => b.day === n);
  const block = (start, length, cls, id) =>
    '<i data-block="' +
    id +
    '" class="' +
    cls +
    '" style="left:' +
    ((start - startHour) * 100) / span +
    '%;width:' +
    (length * 100) / span +
    '%"></i>';
  const bars = entries
    .map(
      (b) =>
        block(b.start, b.minutes, b.status, b.id) +
        (b.buffer ? block(b.start + b.minutes, b.buffer, 'buffer', b.id) : ''),
    )
    .join('');
  const desc = entries.length
    ? entries.length + ' booking' + (entries.length === 1 ? '' : 's')
    : openDay(n)
    ? 'No bookings'
    : 'Closed';
  return `<button data-date="${n}" class="day-track ${n === 16 ? 'today' : ''} ${
    !openDay(n) ? 'closed' : ''
  }" aria-pressed="${dateField.value === isoDay(n)}" aria-label="${format(n)}, ${desc}">
 <span class="track-day">${dayText(n, { weekday: 'short' })}<b>${day(n).getDate()}</b></span>
 <span class="rail">${bars}</span><span class="track-count">${entries.length || '–'}</span></button>`;
}
function renderWeek() {
  $('#detail-tip').hidden = true;
  const entries = visits
    .filter((b) => holdsTime(b) && b.day >= week && b.day < week + 7)
    .sort(chronological);
  const short = (n) => dayText(n, { month: 'short', day: 'numeric' });
  $('#week-title-text').textContent =
    week === weekStart
      ? 'This week'
      : week === weekStart + 7
      ? 'Next week'
      : week === weekStart - 7
      ? 'Last week'
      : 'Your week';
  $('#week-total').textContent =
    entries.length +
    ' booking' +
    (entries.length === 1 ? '' : 's') +
    ' · ' +
    duration(entries.reduce((t, b) => t + b.minutes, 0));
  $('#week-range').textContent =
    short(week) +
    ' – ' +
    (day(week).getMonth() === day(week + 6).getMonth() ? day(week + 6).getDate() : short(week + 6)) +
    ', ' +
    day(week + 6).getFullYear();
  const focus = document.activeElement?.dataset.date;
  const periods = Array.from({ length: 7 }, (_, i) => windowsOn(week + i)).flat();
  const startHour =
    Math.floor(Math.min(540, ...periods.map((r) => r[0]), ...entries.map((b) => b.start)) / 60) * 60;
  const lastHour = Math.min(
    1440,
    Math.ceil(
      Math.max(1020, ...periods.map((r) => r[1]), ...entries.map((b) => b.start + b.minutes)) / 60,
    ) * 60,
  );
  $('.scale .axis').innerHTML = [startHour, (startHour + lastHour) / 2, lastHour]
    .map((time) => '<span>' + localTime(time).replace(':00', '') + '</span>')
    .join('');
  $('#week-days').innerHTML = Array.from({ length: 7 }, (_, i) =>
    weekRow(week + i, entries, startHour, lastHour - startHour),
  ).join('');
  if (focus) $('#week-days [data-date="' + focus + '"]')?.focus({ preventScroll: true });
}
function renderBookings() {
  $('#detail-tip').hidden = true;
  renderList();
  renderWeek();
}
function jumpToDate() {
  modal(
    'Jump to date',
    '<form id="jump"><label class="field">Date<input required type="date" value="' +
      (dateField.value || isoDay(week === weekStart ? 16 : week)) +
      '"></label><button class="primary">Show bookings</button></form>',
  );
  $('#jump').onsubmit = (e) => {
    e.preventDefault();
    const n = dateIndex($('#jump input').value);
    dialog.close();
    applyDay(n);
  };
}
function exportCsv() {
  const rows = listForView();
  const data = [
    [
      'Booking ID',
      'Client',
      'Email',
      'Phone',
      'Service',
      'Date',
      'Start',
      'End',
      'Status',
      'Amount (' + owner.currency + ')',
      'Payment',
      'Notes',
    ],
    ...rows.map((b) => [
      b.id,
      b.name,
      b.email,
      b.phone,
      titleOf(b),
      isoDay(b.day),
      when(b.start),
      when(b.start + b.minutes),
      statuses[b.status],
      (b.amount / 100).toFixed(2),
      paymentLabel(b),
      b.description,
    ]),
  ];
  downloadRows(data, 'bookings');
  message('Exported ' + rows.length + ' booking' + (rows.length === 1 ? '' : 's'));
}
query.oninput = () => {
  page = 0;
  renderList();
};
serviceField.onchange = () => {
  page = 0;
  renderList();
};
statusField.onchange = () => {
  view = 'all';
  page = 0;
  renderList();
};
dateField.onchange = () => {
  page = 0;
  view = 'all';
  if (dateField.value) week = weekOf(dateIndex(dateField.value));
  renderBookings();
};
$('#coast').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const { view: tab, date, do: action, remove } = btn.dataset;
  if (tab) {
    view = tab;
    page = 0;
    dateField.value = statusField.value = '';
    renderBookings();
    return;
  }
  if (date) {
    if (dateField.value === isoDay(+date)) {
      resetList();
      renderBookings();
    } else applyDay(+date);
    $('#detail-tip').hidden = true;
    if (innerWidth <= 1000) $('.manifest').scrollIntoView({ block: 'start' });
    return;
  }
  if (remove) {
    $('#' + remove + '-filter').value = '';
    page = 0;
    renderBookings();
    return;
  }
  switch (action) {
    case 'settings':
      toggleSettings($('#settings').hidden);
      return;
    case 'filters':
      $('#filter-box').hidden = !$('#filter-box').hidden;
      btn.setAttribute('aria-expanded', String(!$('#filter-box').hidden));
      renderList();
      return;
    case 'reset':
      resetList();
      week = weekStart;
      break;
    case 'earlier':
    case 'later':
      week += action === 'earlier' ? -7 : 7;
      renderWeek();
      return;
    case 'today':
      applyDay(todayIndex);
      return;
    case 'date':
      jumpToDate();
      return;
    case 'more':
    case 'back':
      page += action === 'more' ? 1 : -1;
      renderList();
      return;
    case 'export':
      exportCsv();
      return;
    case 'new':
      openBookingForm();
      return;
    case 'detail':
      showBooking(visits.find((b) => b.id === +btn.dataset.booking));
      return;
    case 'close':
      dialog.close();
      return;
    default:
      return;
  }
  renderBookings();
});
function highlightVisit(id) {
  for (const node of document.querySelectorAll('[data-block],[data-booking]'))
    node.classList.toggle('highlight', !!id && (node.dataset.block || node.dataset.booking) === id);
}
for (const event of ['pointerover', 'focusin']) {
  $('#itinerary').addEventListener(event, (e) =>
    highlightVisit(e.target.closest('[data-booking]')?.dataset.booking),
  );
  $('#week-days').addEventListener(event, (e) => {
    const btn = e.target.closest('[data-date]');
    if (!btn) return;
    const id = e.target.dataset.block;
    highlightVisit(id);
    const b = visits.find((b) => b.id === +id);
    const tip = $('#detail-tip'),
      r = btn.getBoundingClientRect();
    const buffer = e.target.classList.contains('buffer');
    tip.textContent = b
      ? buffer
        ? b.buffer + ' min buffer after ' + b.name
        : when(b.start) + ' – ' + when(b.start + b.minutes) + ' · ' + b.name
      : btn.getAttribute('aria-label');
    tip.hidden = false;
    tip.style.top = (r.top - tip.offsetHeight < 40 ? r.bottom + 3 : r.top - tip.offsetHeight - 3) + 'px';
    tip.style.left =
      Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, r.left + (r.width - tip.offsetWidth) / 2)) +
      'px';
  });
}
for (const event of ['pointerleave', 'focusout'])
  for (const el of [$('#itinerary'), $('#week-days')])
    el.addEventListener(event, () => {
      highlightVisit();
      $('#detail-tip').hidden = true;
    });
window.addEventListener('scroll', () => ($('#detail-tip').hidden = true), true);
renderBookings();

// Refresh the list only when a session ends, keeping focus and open forms intact.
let refreshTimer;
function syncAgenda() {
  clearTimeout(refreshTimer);
  if (document.hidden) return;
  const focus = document.activeElement?.dataset.booking;
  renderList();
  if (focus) $('[data-booking="' + focus + '"]')?.focus({ preventScroll: true });
  const now = sampleMinute();
  const nextEnd = Math.min(
    ...visits.filter((b) => b.day === 16 && b.start + b.minutes > now).map((b) => b.start + b.minutes),
  );
  if (Number.isFinite(nextEnd))
    refreshTimer = setTimeout(syncAgenda, (nextEnd - now) * minuteMs - (elapsed() % minuteMs));
}
document.addEventListener('visibilitychange', syncAgenda);
window.addEventListener('pageshow', syncAgenda);

// Booking dialog callbacks for the agenda.
function bookingDate() {
  return dateIndex(dateField.value);
}
function afterBookingChange(next) {
  if (next) {
    resetList(upcoming(next) ? 'upcoming' : 'past');
    week = weekOf(next.day);
    page = Math.floor(listForView().findIndex((item) => item.id === next.id) / perPage);
  }
  renderWeek();
  syncAgenda();
  if (next) $('[data-booking="' + next.id + '"]')?.focus();
}
