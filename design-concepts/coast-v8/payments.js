// All figures are derived from the same tab-local payments used by Clients and Bookings.
const paymentLabels = {
  completed: 'Paid',
  pending: 'Pending',
  refunded: 'Refunded',
  rejected: 'Failed',
  closed: 'Closed',
};
const methodName = (p) => (p.method === 'stripe' ? 'Card' : 'Cash');
const methodIcon = (p) => icon(p.method === 'stripe' ? 'card' : 'cash');
const stateOf = (b) => (b.payment.status === 'pending' && !holdsTime(b) ? 'closed' : b.payment.status);
const isDeposit = (b) => b.payment.amount < b.amount;
const recordNumber = (b) => 'SB-' + (4100 + b.id);
const reference = (b) =>
  b.payment.method === 'stripe' ? 'pi_demo_' + (108200 + b.id) : recordNumber(b);
const rowTime = (b) => paymentDay(b.payment) * 1440 + paymentTime(b.payment);
const dateText = (n) => dayText(n, { month: 'short', day: 'numeric' });
const dateSpan = (a, b) => {
  if (a === b) return format(a) + ', ' + day(a).getFullYear();
  const start =
    dateText(a) + (day(a).getFullYear() !== day(b).getFullYear() ? ', ' + day(a).getFullYear() : '');
  return (
    start +
    ' – ' +
    (day(a).getMonth() === day(b).getMonth() && day(a).getFullYear() === day(b).getFullYear()
      ? day(b).getDate()
      : dateText(b)) +
    ', ' +
    day(b).getFullYear()
  );
};
const transactionBadge = (b) => {
  const key = stateOf(b);
  return (
    '<span class="badge ' +
    { completed: 'green', pending: 'amber', rejected: 'failed', refunded: 'returned', closed: 'ended' }[
      key
    ] +
    '">' +
    paymentLabels[key] +
    '</span>'
  );
};
const periods = {
  week: ['Last 7 days', todayIndex - 6, todayIndex],
  rolling: ['Last 30 days', todayIndex - 29, todayIndex],
  month: ['This month', 1, todayIndex],
  previous: ['Last month', -29, 0],
  all: ['All time', null, todayIndex],
  custom: ['Custom dates', 1, todayIndex],
};
let range = 'rolling',
  page = 0,
  tab = 'all',
  method = '',
  bucket = null,
  sort = 'date',
  direction = -1;
let inPeriod = [],
  groups = [];
const perPage = 7;
const query = $('#query'),
  menu = $('#period-menu'),
  picker = $('#period-choice');
const sumReceived = (list) => list.reduce((sum, b) => sum + receivedCents(b.payment), 0);
const byDate = (a, b) => rowTime(a) - rowTime(b) || a.id - b.id;
const transaction = (id) => visits.find((b) => b.id === +id && b.payment);
const countText = (n) => n + ' payment' + (n === 1 ? '' : 's');
function field(b) {
  switch (sort) {
    case 'amount':
      return b.payment.amount;
    case 'date':
      return rowTime(b);
    case 'client':
      return b.name;
    case 'status':
      return paymentLabels[stateOf(b)];
    case 'method':
      return methodName(b.payment);
  }
}
function filtered() {
  const q = query.value.trim().toLowerCase();
  return inPeriod
    .filter((b) => {
      const p = b.payment,
        n = paymentDay(p);
      if (tab !== 'all' && tab !== stateOf(b)) return false;
      if (method && p.method !== method) return false;
      if (bucket && (n < bucket.start || n > bucket.end)) return false;
      return (
        !q ||
        [b.name, b.email, titleOf(b), methodName(p), recordNumber(b), reference(b)].some((text) =>
          text.toLowerCase().includes(q),
        )
      );
    })
    .sort((a, b) => {
      const x = field(a),
        y = field(b);
      return direction * (typeof x === 'number' ? x - y : x.localeCompare(y)) || byDate(b, a);
    });
}
function paymentRow(b) {
  const p = b.payment,
    n = paymentDay(p);
  const date = n === todayIndex ? 'Today' : n === todayIndex - 1 ? 'Yesterday' : dateText(n);
  return `<button class="client-grid client-row payment-grid pay-row" data-payment="${b.id}">
 <span class="client-label">${avatarFor(b)}<span><b>${escapeText(b.name)}</b><small>${escapeText(
   titleOf(b),
 )}</small></span></span>
 <span class="pay-date" title="${format(n)}, ${when(paymentTime(p))}">${date}</span>
 <span class="pay-method">${methodIcon(p)}${methodName(p)}</span>
 ${transactionBadge(b)}
 <span class="pay-money">${dollars(p.amount)}${
   isDeposit(b) ? '<small>Deposit</small>' : ''
 }</span>${icon('right')}</button>`;
}
function renderList() {
  const rows = filtered(),
    total = rows.length;
  page = Math.max(0, Math.min(page, Math.ceil(total / perPage) - 1));
  const start = page * perPage,
    visible = rows.slice(start, start + perPage);
  const count = inPeriod.filter((b) => stateOf(b) === 'pending').length;
  $('#pending-count').textContent = count;
  $('#pending-count').hidden = !count;
  for (const btn of document.querySelectorAll('[data-status]'))
    btn.setAttribute('aria-pressed', String(btn.dataset.status === tab));
  for (const btn of document.querySelectorAll('[data-sort]')) {
    const order = btn.dataset.sort === sort ? (direction === 1 ? 'ascending' : 'descending') : '';
    btn.dataset.order = order;
    btn.setAttribute('aria-label', 'Sort by ' + btn.textContent + (order ? ', currently ' + order : ''));
  }
  const chip = (key, label) =>
    '<button class="chip" data-clear="' +
    key +
    '" aria-label="Clear ' +
    label +
    ' filter">' +
    label +
    icon('x') +
    '</button>';
  $('#applied').innerHTML =
    (method ? chip('method', methodName({ method })) : '') +
    (bucket ? chip('bucket', dateSpan(bucket.start, bucket.end)) : '');
  $('#applied').hidden = !method && !bucket;
  for (const btn of document.querySelectorAll('[data-method]'))
    btn.setAttribute('aria-pressed', String(btn.dataset.method === method));
  for (const btn of document.querySelectorAll('[data-bucket]'))
    btn.setAttribute('aria-pressed', String(groups[+btn.dataset.bucket] === bucket));
  $('#payments').innerHTML = visible.map(paymentRow).join('');
  $('.ledger .labels').hidden = !total;
  $('#paging').hidden = !total;
  $('[data-do=export]').disabled = !total;
  $('#no-payments').hidden = !!total;
  if (!total) {
    const emptyRange = !inPeriod.length;
    $('#no-payments h2').textContent = emptyRange
      ? 'No payments in this period'
      : 'No matching payments';
    $('#no-payments p').textContent = emptyRange
      ? 'Choose a different date range.'
      : 'Try a different search or clear the filters.';
    $('#no-payments button').textContent = emptyRange ? 'Show all dates' : 'Clear filters';
  }
  $('#page-count').textContent =
    (total > perPage ? start + 1 + '–' + (start + visible.length) + ' of ' : '') + countText(total);
  $('#paging .actions').hidden = total <= perPage;
  $('#page-no').textContent = page + 1 + ' / ' + Math.ceil(total / perPage);
  $('[data-do=back]').disabled = !page;
  $('[data-do=more]').disabled = start + perPage >= total;
}
function drawActivity(first, last, paid) {
  const length = last - first + 1;
  const step = Math.ceil(length / 16);
  const count = Math.ceil(length / step);
  groups = Array.from({ length: count }, (_, i) => {
    const start = first + i * step,
      end = Math.min(last, start + step - 1);
    const amount = sumReceived(
      paid.filter((b) => paymentDay(b.payment) >= start && paymentDay(b.payment) <= end),
    );
    const label = start === end ? dateText(start) : dateText(start) + ' – ' + dateText(end);
    return { start, end, label, amount };
  });
  const max = Math.max(1, ...groups.map((g) => g.amount));
  $('#chart-hint').textContent = step === 1 ? 'Daily totals' : step + '-day totals';
  $('#receipt-chart').innerHTML = groups
    .map(
      (g, i) =>
        `<button class="${g.amount ? '' : 'zero'}" data-bucket="${i}" aria-label="${g.label}, ${dollars(
          g.amount,
        )} received" style="--height:${(100 * g.amount) / max}%;--delay:${i * 18}ms"><i></i></button>`,
    )
    .join('');
  const labels = length < 5 ? groups.map((g) => g.start) : [first, first + Math.floor(length / 2), last];
  $('#receipt-axis').classList.toggle('short', length < 5);
  $('#receipt-axis').innerHTML = labels.map((n) => '<span>' + dateText(n) + '</span>').join('');
  if (bucket) bucket = groups.find((g) => g.start === bucket.start && g.end === bucket.end) || null;
}
function renderSummary(first, last) {
  const paid = inPeriod.filter((b) => stateOf(b) === 'completed');
  $('#received-total').textContent = dollars(sumReceived(paid));
  $('#received-count').textContent = countText(paid.length);
  drawActivity(first, last, paid);
  $('#methods').innerHTML = ['stripe', 'cash']
    .map((key) => {
      const subset = paid.filter((b) => b.payment.method === key);
      const label = methodName({ method: key });
      return `<button data-method="${key}" aria-label="Filter paid ${label.toLowerCase()} payments, ${dollars(
        sumReceived(subset),
      )}">
   ${methodIcon({ method: key })}<span>${label}</span><b>${dollars(sumReceived(subset))}</b>${icon(
     'right',
   )}</button>`;
    })
    .join('');
  const due = inPeriod.filter(canRecordCash).sort(chronological);
  $('#cash-total').textContent = dollars(due.reduce((sum, b) => sum + b.payment.amount, 0));
  $('#cash-list').innerHTML =
    due
      .slice(0, 2)
      .map(
        (b) => `<button data-payment="${b.id}">${avatarFor(b)}
 <span class="visit-label"><b>${escapeText(b.name)}</b><small>${
   b.day === todayIndex ? 'Today' : b.day === todayIndex + 1 ? 'Tomorrow' : dateText(b.day)
 } · ${when(b.start)}</small></span>
 <span class="cost">${dollars(b.payment.amount)}</span>${icon('right')}</button>`,
      )
      .join('') || '<p class="settled">' + icon('check') + 'No cash to collect for this period</p>';
  if (due.length > 2)
    $('#cash-list').insertAdjacentHTML(
      'beforeend',
      '<button class="plain" data-do="cash-list">View all ' +
        due.length +
        ' cash payments ' +
        icon('arrow') +
        '</button>',
    );
}
function renderPayments() {
  const records = visits.filter((b) => b.payment);
  const [label, from, last] = periods[range];
  const first = from ?? Math.min(todayIndex, ...records.map((b) => paymentDay(b.payment)));
  inPeriod = records.filter((b) => paymentDay(b.payment) >= first && paymentDay(b.payment) <= last);
  $('#period-choice span').textContent = label;
  $('#summary').textContent = dateSpan(first, last) + ' · ' + countText(inPeriod.length);
  renderSummary(first, last);
  renderList();
}
function resetFilters() {
  page = 0;
  tab = 'all';
  method = '';
  bucket = null;
  query.value = '';
}
function togglePeriod(open, restore = false) {
  menu.hidden = !open;
  picker.setAttribute('aria-expanded', String(open));
  if (open) {
    menu.innerHTML = Object.entries(periods)
      .map(
        ([key, [label]]) =>
          '<button data-period="' +
          key +
          '" aria-pressed="' +
          (range === key) +
          '">' +
          label +
          (key === range ? icon('check') : '') +
          '</button>',
      )
      .join('');
    const r = picker.getBoundingClientRect();
    menu.style.top = r.bottom + 8 + 'px';
    menu.style.left = Math.max(8, r.right - menu.offsetWidth) + 'px';
    $('#period-menu [aria-pressed=true]').focus({ preventScroll: true });
  } else if (restore) picker.focus({ preventScroll: true });
}
function changePeriod(key) {
  togglePeriod(false, true);
  if (key === 'custom') {
    const [, a, b] = periods[range];
    modal(
      'Custom dates',
      `<form id="payment-range"><div class="field-pair">
  <label class="field">From<input name="from" required type="date" value="${isoDay(
    a ?? -29,
  )}" max="${isoDay(todayIndex)}"></label>
  <label class="field">Through<input name="through" required type="date" value="${isoDay(
    b,
  )}" max="${isoDay(todayIndex)}"></label></div>
  <div class="line form-actions"><button type="button" data-do="close">Cancel</button><button class="primary">Apply dates</button></div></form>`,
    );
    const form = $('#payment-range');
    const { from, through } = form.elements;
    const check = () =>
      through.setCustomValidity(
        through.value < from.value ? 'Choose an end date on or after the start date.' : '',
      );
    form.oninput = check;
    form.onsubmit = (e) => {
      e.preventDefault();
      periods.custom = ['Custom dates', dateIndex(from.value), dateIndex(through.value)];
      dialog.close();
      range = 'custom';
      resetFilters();
      renderPayments();
    };
    return;
  }
  range = key;
  resetFilters();
  renderPayments();
}
function showPayment(b) {
  const p = b.payment,
    paid = p.status === 'completed',
    state = stateOf(b);
  const title = paid
    ? 'Payment received'
    : state === 'refunded'
    ? 'Payment refunded'
    : state === 'pending'
    ? 'Awaiting payment'
    : state === 'closed'
    ? 'Payment closed'
    : 'Payment failed';
  const row = (label, text) => '<dt>' + label + '</dt><dd>' + text + '</dd>';
  const date = (n) => format(n) + ', ' + day(n).getFullYear();
  modal(
    'Payment details',
    `<div class="receipt">
 <div class="receipt-top"><p>${title}</p><h3>${dollars(p.amount)}</h3><small>${date(
   paymentDay(p),
 )} · ${when(paymentTime(p))}</small></div>
 <div class="identity">${avatarFor(b)}<div><h3>${escapeText(b.name)}</h3><small>${escapeText(
   b.email,
 )}</small></div>${transactionBadge(b)}</div>
 <dl>
 ${row('Service', escapeText(titleOf(b)))}
 ${row('Appointment', format(b.day) + ' · ' + when(b.start))}
 ${row('Service price', priceLabel(b.amount))}
 ${row('Payment type', isDeposit(b) ? 'Deposit' : 'Full payment')}
 ${row('Method', p.method === 'stripe' ? 'Card via Stripe' : 'Cash')}
 ${paid && isDeposit(b) ? row('Remaining balance', dollars(b.amount - p.amount)) : ''}
 ${p.refundedCents ? row('Refunded', dollars(p.refundedCents)) : ''}
 ${p.paidDay != null ? row('Originally recorded', date(p.createdDay)) : ''}
 </dl>
 <div class="reference line"><span>${
   p.method === 'stripe' ? 'Transaction ID' : 'Payment reference'
 }</span>
 <button data-do="copy" class="plain" aria-label="Copy payment reference">${reference(b)} ${icon(
   'copy',
 )}</button></div>
 <div class="line form-actions"><button data-do="booking">${icon('calendar')}View booking</button>
 ${
   canRecordCash(b)
     ? '<button class="primary" data-do="collect">' + icon('check') + ' Mark as paid</button>'
     : ''
 }</div>
 </div>`,
  );
  $('.receipt [data-do=booking]').onclick = () => showBooking(b);
  const collect = $('.receipt [data-do=collect]');
  if (collect) collect.onclick = () => confirmCash(b, () => showPayment(b));
  $('.receipt [data-do=copy]').onclick = async (e) => {
    const btn = e.currentTarget;
    try {
      await navigator.clipboard.writeText(reference(b));
      btn.innerHTML = 'Copied ' + icon('check');
      setTimeout(() => (btn.innerHTML = reference(b) + ' ' + icon('copy')), 1600);
    } catch {
      const field = document.createElement('input');
      field.value = reference(b);
      field.readOnly = true;
      field.setAttribute('aria-label', 'Copy payment reference');
      btn.replaceWith(field);
      field.select();
    }
  };
}
function exportPayments() {
  const records = filtered();
  downloadRows(
    [
      [
        'Reference',
        'Transaction ID',
        'Client',
        'Email',
        'Service',
        'Payment date',
        'Method',
        'Type',
        'Status',
        'Amount (' + owner.currency + ')',
        'Received (' + owner.currency + ')',
      ],
      ...records.map((b) => [
        recordNumber(b),
        b.payment.method === 'stripe' ? reference(b) : '',
        b.name,
        b.email,
        titleOf(b),
        isoDay(paymentDay(b.payment)),
        methodName(b.payment),
        isDeposit(b) ? 'Deposit' : 'Full payment',
        paymentLabels[stateOf(b)],
        (b.payment.amount / 100).toFixed(2),
        (receivedCents(b.payment) / 100).toFixed(2),
      ]),
    ],
    'payments',
  );
  message('Exported ' + countText(records.length));
}
function afterBookingChange() {
  page = 0;
  renderPayments();
}
function bookingDate() {
  return todayIndex;
}
query.oninput = () => {
  page = 0;
  renderList();
};
$('#coast').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const data = btn.dataset;
  if (data.status) {
    tab = data.status;
    bucket = null;
    method = '';
    page = 0;
  } else if (data.sort) {
    direction = sort === data.sort ? -direction : ['date', 'amount'].includes(data.sort) ? -1 : 1;
    sort = data.sort;
    page = 0;
  } else if (data.period) return changePeriod(data.period);
  else if (data.payment) return showPayment(transaction(data.payment));
  else if (data.method) {
    const next = method === data.method ? '' : data.method;
    resetFilters();
    method = next;
    tab = next ? 'completed' : 'all';
  } else if (data.bucket !== undefined) {
    hideDetail();
    const next = groups[+data.bucket] === bucket ? null : groups[+data.bucket];
    resetFilters();
    bucket = next;
    tab = next ? 'completed' : 'all';
  } else if (data.clear) {
    method = '';
    bucket = null;
    tab = 'all';
    page = 0;
  } else
    switch (data.do) {
      case 'period':
        togglePeriod(menu.hidden);
        return;
      case 'settings':
        toggleSettings($('#settings').hidden);
        return;
      case 'close':
        dialog.close();
        return;
      case 'export':
        exportPayments();
        return;
      case 'cash-list':
        resetFilters();
        method = 'cash';
        tab = 'pending';
        break;
      case 'back':
        page--;
        break;
      case 'more':
        page++;
        break;
      case 'reset':
        if (!inPeriod.length) range = 'all';
        resetFilters();
        renderPayments();
        return;
      default:
        return;
    }
  renderList();
  if (innerWidth <= 1000 && btn.closest('.insights')) $('.manifest').scrollIntoView({ block: 'start' });
});
for (const name of ['pointerdown', 'focusin'])
  document.addEventListener(name, (e) => {
    if (!menu.hidden && !e.target.closest('#period-menu,#period-choice')) togglePeriod(false);
  });
document.addEventListener('keydown', (e) => {
  if (menu.hidden) return;
  if (e.key === 'Escape') togglePeriod(false, true);
  if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault();
    const buttons = [...menu.children];
    buttons[
      (buttons.indexOf(document.activeElement) + (e.key === 'ArrowUp' ? -1 : 1) + buttons.length) %
        buttons.length
    ].focus();
  }
});
const hideDetail = () => ($('#detail-tip').hidden = true);
for (const name of ['pointerover', 'focusin'])
  $('#receipt-chart').addEventListener(name, (e) => {
    const btn = e.target.closest('[data-bucket]');
    if (!btn) return;
    const box = btn.getBoundingClientRect(),
      tip = $('#detail-tip');
    const group = groups[+btn.dataset.bucket];
    tip.textContent = group.label + ' · ' + dollars(group.amount);
    tip.hidden = false;
    tip.style.left =
      Math.max(
        8,
        Math.min(innerWidth - tip.offsetWidth - 8, box.left + (box.width - tip.offsetWidth) / 2),
      ) + 'px';
    tip.style.top = box.top - tip.offsetHeight - 4 + 'px';
  });
for (const name of ['pointerleave', 'focusout']) $('#receipt-chart').addEventListener(name, hideDetail);
for (const name of ['scroll', 'resize'])
  window.addEventListener(name, () => {
    hideDetail();
    if (!menu.hidden) togglePeriod(false);
  });
renderPayments();
