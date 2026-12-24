// Match the plugin's email grouping. Earlier contact details remain searchable.
const clientKey = (b) => b.email.trim().toLowerCase();
const paidAmount = (b) => receivedCents(b.payment);
const startsLater = (b) => b.day > todayIndex || (b.day === todayIndex && b.start >= sampleMinute());
const clientDate = (n) =>
  dayText(n, {
    month: 'short',
    day: 'numeric',
    ...(day(n).getFullYear() !== 2026 ? { year: 'numeric' } : {}),
  });
function groupClients() {
  const grouped = new Map();
  for (const b of visits) {
    if (b.status === 'expired') continue;
    const key = clientKey(b);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(b);
  }
  return Array.from(grouped, ([key, bookings]) => {
    const latest = bookings.reduce((a, b) => (a.id > b.id ? a : b));
    bookings.sort(chronological);
    const live = bookings.filter(holdsTime);
    const last = live.filter((b) => !startsLater(b)).at(-1);
    const next = live.find(startsLater);
    return {
      key,
      name: latest.name,
      email: latest.email,
      phone: latest.phone || '',
      color: latest.color,
      count: bookings.length,
      bookings,
      last,
      next,
      serviceId: (last || next || latest).booking_type_id,
      returning: bookings.filter((b) => b.status === 'approved').length >= 2,
      paid: bookings.reduce((sum, b) => sum + paidAmount(b), 0),
    };
  });
}
let clients = groupClients();
let selectedKey,
  filter = 'all',
  sort = 'next',
  direction = 1,
  page = 0;
const perPage = 7;
const query = $('#query');
const currentClient = () => clients.find((c) => c.key === selectedKey);
function compareClients(a, b) {
  const field = (c) => {
    if (sort === 'next' || sort === 'last') return c[sort] ? c[sort].day * 1440 + c[sort].start : null;
    return c[sort];
  };
  const x = field(a),
    y = field(b);
  if ((x === null) !== (y === null)) return x === null ? 1 : -1;
  const difference = sort === 'name' ? x.localeCompare(y) : x - y;
  return direction * difference || a.name.localeCompare(b.name);
}
function filteredClients() {
  const q = query.value.trim().toLowerCase();
  const digits = q.replace(/\D/g, '');
  return clients
    .filter((c) => {
      if (filter === 'returning' && !c.returning) return false;
      if (filter === 'unbooked' && c.next) return false;
      return (
        !q ||
        c.bookings.some(
          (b) =>
            [b.name, b.email, b.phone].some((v) => v?.toLowerCase().includes(q)) ||
            (digits && !/[a-z]/i.test(q) && b.phone?.replace(/\D/g, '').includes(digits)),
        )
      );
    })
    .sort(compareClients);
}
function bookingDateLabel(b) {
  if (!b) return '<span class="no-date">—</span>';
  const soon = b.day === todayIndex || b.day === todayIndex + 1;
  const label = soon ? (b.day === todayIndex ? 'Today' : 'Tomorrow') : clientDate(b.day);
  return (
    '<span class="date-cell ' +
    (b.day === todayIndex ? 'on-day' : '') +
    '">' +
    label +
    (soon ? '<small>' + when(b.start) + '</small>' : '') +
    '</span>'
  );
}
function clientRow(c, index) {
  return `<button class="client-grid client-row" data-client="${index}" aria-pressed="${
    c.key === selectedKey
  }" aria-controls="profile">
 <span class="client-label">${avatarFor(c)}<span><b>${escapeText(
   c.name,
 )}</b><small class="list-email">${escapeText(c.email)}</small><small class="list-phone">${escapeText(
   c.phone || c.email,
 )}</small></span></span>
 <span class="client-count">${c.count}</span>
 <span class="last-date">${bookingDateLabel(c.last)}</span>
 <span>${bookingDateLabel(c.next)}</span>
 <span class="cost">${dollars(c.paid)}</span>
 </button>`;
}
function visitButton(b, full = false) {
  const active = holdsTime(b) && upcoming(b);
  const date =
    b.day === todayIndex ? 'Today' : b.day === todayIndex + 1 ? 'Tomorrow' : clientDate(b.day);
  const paymentSummary = b.amount ? '<small>' + dollars(paidAmount(b)) + ' paid</small>' : '';
  const tag =
    active || !holdsTime(b)
      ? badgeFor(b)
      : '<span class="past-price">' + priceLabel(b.amount) + '</span>';
  return `<button data-visit="${b.id}" class="profile-visit ${active ? 'scheduled' : ''}">
 <span class="visit-label"><b>${escapeText(titleOf(b))}</b><small>${date} · ${when(
   b.start,
 )}</small></span>
 ${
   full ? badgeFor(b) + '<span class="cost">' + priceLabel(b.amount) + paymentSummary + '</span>' : tag
 }${icon('right')}</button>`;
}
function timeline(c) {
  const upcomingVisits = c.bookings.filter((b) => holdsTime(b) && upcoming(b));
  return [...upcomingVisits, ...c.bookings.filter((b) => !upcomingVisits.includes(b)).reverse()];
}
function renderProfile() {
  const c = currentClient();
  $('.profile').hidden = !c;
  if (!c) return;
  $('#portrait').innerHTML = avatarFor(c);
  const firstDate = c.bookings[0].day;
  const first =
    firstDate > todayIndex
      ? 'First booking on ' + clientDate(firstDate)
      : 'Client since ' + dayText(firstDate, { month: 'long', year: 'numeric' });
  $('#profile-name').innerHTML = '<h2>' + escapeText(c.name) + '</h2><p>' + first + '</p>';
  const contact = (
    field,
    symbol,
    label,
  ) => `<button data-copy="${field}" aria-label="Copy ${label}, ${escapeText(
    c[field],
  )}" title="Copy ${label}">
  ${icon(symbol)}<span>${escapeText(c[field])}</span>${icon('copy')}</button>`;
  $('#contact').innerHTML =
    contact('email', 'mail', 'email') + (c.phone ? contact('phone', 'phone', 'phone number') : '');
  $('.history-heading h3').textContent = 'Bookings (' + c.count + ')';
  const recent = timeline(c).slice(0, 3);
  $('#recent').innerHTML = recent.map((b) => visitButton(b)).join('');
  $('#profile').classList.toggle('full-preview', recent.length === 3);
}
function showHistory() {
  const c = currentClient();
  modal(
    'Booking history',
    `<div id="client-history">
 <div class="identity">${avatarFor(c)}<div><h3>${escapeText(c.name)}</h3><small>${escapeText(
   c.email,
 )}</small></div><div class="history-total"><b>${dollars(
   c.paid,
 )}</b><small>Total paid</small></div></div>
 ${timeline(c)
   .map((b) => visitButton(b, true))
   .join('')}
 </div>`,
  );
}
let displayed = [];
function renderDirectory(keepSelection = false) {
  const results = filteredClients(),
    total = results.length;
  if (keepSelection) {
    const idx = results.findIndex((c) => c.key === selectedKey);
    if (idx >= 0) page = Math.floor(idx / perPage);
  }
  page = Math.max(0, Math.min(page, Math.ceil(total / perPage) - 1));
  displayed = results.slice(page * perPage, (page + 1) * perPage);
  if (!displayed.some((c) => c.key === selectedKey)) selectedKey = displayed[0]?.key;
  $('#summary').textContent =
    clients.length +
    ' client' +
    (clients.length === 1 ? '' : 's') +
    ' · ' +
    clients.filter((c) => c.returning).length +
    ' returning';
  for (const el of document.querySelectorAll('[data-filter]'))
    el.setAttribute('aria-pressed', String(el.dataset.filter === filter));
  for (const el of document.querySelectorAll('[data-sort]')) {
    const active = el.dataset.sort === sort;
    const order = direction === 1 ? 'ascending' : 'descending';
    el.setAttribute('aria-label', 'Sort by ' + el.textContent + (active ? ', currently ' + order : ''));
    el.dataset.order = active ? order : '';
  }
  $('#clients').innerHTML = displayed.map(clientRow).join('');
  $('#no-clients').hidden = !!total;
  $('.directory .labels').hidden = !total;
  $('#paging').hidden = !total;
  $('[data-do=export]').disabled = !total;
  if (!total) {
    const any = clients.length > 0;
    $('#no-clients h2').textContent = any ? 'No matching clients' : 'No clients yet';
    $('#no-clients p').textContent = any
      ? 'Try another name, email address or phone number.'
      : 'Clients appear here after their first booking.';
    $('#no-clients button').dataset.do = any ? 'reset' : 'new';
    $('#no-clients button').textContent = any ? 'Clear filters' : 'New booking';
  }
  $('#page-count').textContent =
    (total > perPage ? page * perPage + 1 + '–' + (page * perPage + displayed.length) + ' of ' : '') +
    total +
    ' client' +
    (total === 1 ? '' : 's');
  $('#page-no').textContent = page + 1 + ' / ' + Math.ceil(total / perPage);
  $('#paging .actions').hidden = total <= perPage;
  $('[data-do=back]').disabled = !page;
  $('[data-do=more]').disabled = (page + 1) * perPage >= total;
  renderProfile();
}
function chooseClient(index) {
  selectedKey = displayed[index].key;
  for (const el of document.querySelectorAll('[data-client]'))
    el.setAttribute('aria-pressed', String(+el.dataset.client === index));
  renderProfile();
  if (matchMedia('(max-width:1000px)').matches) $('#profile').scrollIntoView({ block: 'nearest' });
}
async function copyContact(button) {
  const field = button.dataset.copy;
  const value = currentClient()[field];
  const label = field === 'email' ? 'Email' : 'Phone number';
  try {
    await navigator.clipboard.writeText(value);
    button.classList.add('copied');
    button.lastElementChild.outerHTML = icon('check');
    message(label + ' copied');
    setTimeout(() => {
      button.classList.remove('copied');
      button.lastElementChild.outerHTML = icon('copy');
    }, 1800);
  } catch {
    modal(
      'Copy ' + label.toLowerCase(),
      '<label class="field copy-field">Select and copy<input readonly></label>',
    );
    $('.copy-field input').value = value;
    $('.copy-field input').select();
  }
}
function exportClients() {
  const rows = filteredClients();
  const date = (b) => (b ? isoDay(b.day) + ' ' + when(b.start) : '');
  downloadRows(
    [
      [
        'Client',
        'Email',
        'Phone',
        'Bookings',
        'Last booking',
        'Next booking',
        'Total paid (' + owner.currency + ')',
      ],
      ...rows.map((c) => [
        c.name,
        c.email,
        c.phone,
        c.count,
        date(c.last),
        date(c.next),
        (c.paid / 100).toFixed(2),
      ]),
    ],
    'clients',
  );
  message('Exported ' + rows.length + ' client' + (rows.length === 1 ? '' : 's'));
}
query.oninput = () => {
  page = 0;
  renderDirectory();
};
$('#coast').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const data = btn.dataset;
  if (data.client !== undefined) return chooseClient(+data.client);
  if (data.visit) return showBooking(visits.find((b) => b.id === +data.visit));
  if (data.copy) return copyContact(btn);
  if (data.filter) {
    filter = data.filter;
    page = 0;
    renderDirectory();
    return;
  }
  if (data.sort) {
    direction = data.sort === sort ? -direction : ['paid', 'last', 'count'].includes(data.sort) ? -1 : 1;
    sort = data.sort;
    page = 0;
    selectedKey = null;
    renderDirectory();
    return;
  }
  switch (data.do) {
    case 'settings':
      toggleSettings($('#settings').hidden);
      return;
    case 'new':
      openBookingForm();
      return;
    case 'rebook':
      openBookingForm(null, currentClient());
      return;
    case 'close':
      dialog.close();
      return;
    case 'export':
      exportClients();
      return;
    case 'history':
      showHistory();
      return;
    case 'back':
      page--;
      break;
    case 'more':
      page++;
      break;
    case 'reset':
      page = 0;
      query.value = '';
      filter = 'all';
      break;
    default:
      return;
  }
  renderDirectory();
});
// The shared booking dialog refreshes whichever page opened it.
function bookingDate() {
  return todayIndex;
}
function afterBookingChange(next) {
  if (next) {
    selectedKey = clientKey(next);
    filter = 'all';
    query.value = '';
  }
  refreshClients();
  const selected = $('#clients [aria-pressed=true]');
  selected?.focus({ preventScroll: true });
}
let clientTimer;
function refreshClients() {
  clearTimeout(clientTimer);
  if (document.hidden) return;
  const focused = $('#clients :focus')?.dataset.client;
  clients = groupClients();
  renderDirectory(true);
  if (focused !== undefined) $('#clients [aria-pressed=true]')?.focus({ preventScroll: true });
  const now = sampleMinute();
  const changes = visits
    .filter((b) => b.day === todayIndex && holdsTime(b))
    .flatMap((b) => [b.start + 1, b.start + b.minutes])
    .filter((t) => t > now);
  if (changes.length)
    clientTimer = setTimeout(
      refreshClients,
      (Math.min(...changes) - now) * minuteMs - (elapsed() % minuteMs),
    );
}
document.addEventListener('visibilitychange', refreshClients);
window.addEventListener('pageshow', refreshClients);
refreshClients();
