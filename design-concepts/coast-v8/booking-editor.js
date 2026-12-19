// All actions are local to this tab. No emails or payment requests leave the preview.
function paymentLabel(b) {
  const p = b.payment;
  if (!p) return b.amount ? 'No deposit required' : 'Free';
  const partial = p.amount < b.amount;
  if (p.status === 'rejected') return 'Failed';
  if (p.status === 'refunded') return 'Refunded';
  if (p.status === 'completed') return partial ? 'Deposit paid' : 'Paid';
  return holdsTime(b) ? (partial ? 'Deposit unpaid' : 'Unpaid') : 'Not collected';
}
function commit(text, next) {
  const saved = storeVisits();
  dialog.close();
  afterBookingChange(next);
  document.dispatchEvent(new Event('coast:records'));
  message(text + (saved ? '' : ' · Only on this page'));
}
function canRecordCash(b) {
  return holdsTime(b) && b.payment?.status === 'pending' && b.payment.method === 'cash';
}
function confirmCash(b, back) {
  if (!canRecordCash(b)) return;
  const p = b.payment;
  modal(
    'Record cash payment?',
    `<p class="warning"><b>${escapeText(b.name)}</b> · ${format(b.day)}, ${when(b.start)}</p>
 <p>Record ${dollars(p.amount)} received in cash${
   b.status === 'pending' ? ' and confirm this booking' : ''
 }?</p>
 <small>Preview only. No money moves or emails are sent.</small>
 <div class="line form-actions"><button id="go-back">Back</button><button id="proceed" class="primary">Mark as paid</button></div>`,
  );
  $('#go-back').onclick = back;
  $('#proceed').onclick = () => {
    if (!canRecordCash(b)) return;
    b.status = 'approved';
    p.status = 'completed';
    p.paidDay = todayIndex;
    p.paidTime = sampleMinute();
    commit('Cash payment recorded');
  };
}
function showBooking(b) {
  const p = b.payment;
  const paid = p?.status === 'completed';
  const open = holdsTime(b);
  const canPay = canRecordCash(b);
  const confirm = open && b.status === 'pending';
  const btn = (key, label, cls = '') =>
    '<button data-op="' + key + '" class="' + cls + '">' + label + '</button>';
  modal(
    'Booking details',
    `<div class="booking-detail">
 <div class="identity">${avatarFor(b)}<div><h3>${escapeText(b.name)}</h3><small>${escapeText(
   b.email,
 )}</small><small>${escapeText(b.phone)}</small></div>${badgeFor(b)}</div>
 <div class="ticket"><h3>${escapeText(titleOf(b))}</h3><p>${format(b.day)} · ${when(b.start)} – ${when(
   b.start + b.minutes,
 )}</p></div>
 <dl><dt>Service price</dt><dd>${priceLabel(b.amount)}</dd>
 <dt>Payment</dt><dd>${p ? dollars(p.amount) + ' · ' : ''}${paymentLabel(b)}</dd>
 ${p ? '<dt>Method</dt><dd>' + (p.method === 'cash' ? 'Cash' : 'Card') + '</dd>' : ''}
 ${
   paid && b.amount > p.amount
     ? '<dt>Remaining balance</dt><dd>' + dollars(b.amount - p.amount) + '</dd>'
     : ''
 }</dl>
 ${
   b.description
     ? '<div class="client-notes"><b>Notes</b><p>' + escapeText(b.description) + '</p></div>'
     : ''
 }
 <div class="booking-links">${open ? btn('cancel', 'Cancel booking', 'plain') : ''}${
   !paid ? btn('delete', 'Delete', 'plain') : ''
 }</div>
 ${
   open
     ? `<div class="line form-actions">${btn(
         'edit',
         icon('edit') + ' Edit booking',
         confirm || canPay ? '' : 'primary',
       )}
 ${canPay ? btn('paid', 'Mark as paid', confirm ? '' : 'primary') : ''}${
   confirm ? btn('confirm', 'Confirm booking', 'primary') : ''
 }</div>`
     : ''
 }
 </div>`,
  );
  $('.booking-detail').onclick = (e) => {
    const op = e.target.closest('[data-op]')?.dataset.op;
    if (!op) return;
    if (op === 'edit') return openBookingForm(b);
    if (op === 'paid') return confirmCash(b, () => showBooking(b));
    if (op === 'confirm') {
      b.status = 'approved';
      commit('Booking confirmed');
      return;
    }
    const [title, label, copy] = {
      cancel: [
        'Cancel booking?',
        'Cancel booking',
        'This will free up this time and keep the booking in your records.',
      ],
      delete: [
        'Delete booking?',
        'Delete booking',
        'This will remove the booking from this preview. This action cannot be undone.',
      ],
    }[op];
    modal(
      title,
      `<p class="warning"><b>${escapeText(b.name)}</b> · ${format(b.day)}, ${when(b.start)}</p>
    <p>${copy}</p><small>Preview only. No emails, payments or refunds will be sent.</small>
    <div class="line form-actions"><button id="go-back">Back</button><button id="proceed" class="danger">${label}</button></div>`,
    );
    $('#go-back').onclick = () => showBooking(b);
    $('#proceed').onclick = () => {
      if (op === 'delete') visits = visits.filter((item) => item.id !== b.id);
      if (op === 'cancel') b.status = 'cancelled';
      commit(op === 'delete' ? 'Booking deleted' : 'Booking cancelled');
    };
  };
}
function available(n, t, s, current) {
  if (current && n === current.day && t === current.start && current.booking_type_id === s.id)
    return true;
  if (!withinHours(n, t, s.duration)) return false;
  return visits.every(
    (b) =>
      b === current ||
      !holdsTime(b) ||
      b.day !== n ||
      t >= b.start + b.minutes + b.buffer ||
      t + s.duration + defaultBuffer(s) <= b.start,
  );
}
let simulateConflict = previewState === 'slot-taken';
function openBookingForm(b, client) {
  const choices = services.filter((s) => s.active || b?.booking_type_id === s.id);
  if (!choices.length) {
    modal(
      'New booking',
      '<p class="warning">Make a service active before adding a booking.</p><button class="primary" id="services-link">Go to Services</button>',
    );
    $('#services-link').onclick = () => $('[data-page="services.html"]').click();
    return;
  }
  const initialDate = bookingDate();
  const dayValue = b?.day ?? (initialDate >= 16 ? initialDate : 16);
  modal(
    b ? 'Edit booking' : 'New booking',
    `<form id="reservation">
 <div class="field-pair"><label class="field">Service<select name="service" required>
 ${choices
   .map((s) => '<option value="' + s.id + '">' + escapeText(s.name) + '</option>')
   .join('')}</select></label>
 <label class="field">Date<input required name="date" type="date" value="${isoDay(
   dayValue,
 )}" min="${isoDay(Math.min(16, dayValue))}"></label></div>
 <section class="time-choices"><div class="line"><b>Available times</b><span id="rate"></span></div>
 <div id="times" class="slots"></div></section>
 <label class="field">Client name<input required name="client" placeholder="Full name" autocomplete="off"></label>
 <div class="field-pair">
 <label class="field">Email<input required type="email" name="email" placeholder="name@example.com" autocomplete="off"></label>
 <label class="field">Phone<input required type="tel" name="phone" placeholder="Phone number" autocomplete="off"></label>
 </div>
 <label class="field">Notes <span>Optional</span><textarea name="notes" rows="2" placeholder="Anything to remember for this appointment?"></textarea></label>
 <div id="cash-field"><label class="field"><b id="pay-caption"></b><select name="cash"><option value="unpaid">Not paid yet</option><option value="paid">Paid in cash</option></select></label></div>
 ${
   b
     ? ''
     : '<label class="availability"><span>Email the client<small>No emails are sent in this preview.</small></span><input name="notify" type="checkbox" role="switch" ' +
       (owner.notif_new_booking ? 'checked' : '') +
       '></label>'
 }
 <div class="line form-actions"><button type="button" id="cancel-form">Cancel</button><button type="submit" class="primary">${
   b ? 'Save changes' : 'Add booking'
 }</button></div></form>`,
  );
  const form = $('#reservation'),
    f = form.elements;
  f.service.value = b?.booking_type_id || choices[0].id;
  if (client) {
    f.client.value = client.name;
    f.email.value = client.email;
    f.phone.value = client.phone || '';
    if (choices.some((s) => s.id === client.serviceId)) f.service.value = client.serviceId;
  }
  if (b) {
    f.client.value = b.name;
    f.email.value = b.email;
    f.phone.value = b.phone;
    f.notes.value = b.description;
    if (b.payment?.status === 'completed') {
      f.service.disabled = true;
      f.service.parentElement.insertAdjacentHTML(
        'beforeend',
        '<small>Service locked after payment</small>',
      );
    }
  }
  let time = b?.start;
  let conflict = null;
  const getService = () => {
    const s = serviceById(+f.service.value);
    return b?.booking_type_id === s.id
      ? { ...s, duration: b.minutes, buffer_time: b.buffer, price: b.amount }
      : s;
  };
  const candidates = Array.from({ length: 96 }, (_, i) => i * 15);
  if (b && !candidates.includes(b.start)) candidates.push(b.start);
  function updateSlots() {
    const s = getService(),
      n = dateIndex(f.date.value);
    const slots = candidates.filter(
      (t) => available(n, t, s, b) && !(conflict?.day === n && conflict.time === t),
    );
    const due = deposit(s);
    $('#cash-field').hidden = !due || b?.booking_type_id === s.id;
    $('#pay-caption').textContent = 'Deposit · ' + dollars(due);
    $('#rate').textContent = s.duration + ' min · ' + priceLabel(s.price);
    $('#times').innerHTML =
      slots
        .map(
          (t) =>
            '<button type="button" data-start="' +
            t +
            '" aria-pressed="' +
            (t === time) +
            '">' +
            when(t) +
            '</button>',
        )
        .join('') ||
      '<span>No open times on this date.</span><button type="button" class="plain" id="next-open">Next available day ' +
        icon('arrow') +
        '</button>';
    if ($('#next-open'))
      $('#next-open').onclick = () => {
        let next = Math.max(16, Number.isNaN(n) ? 16 : n + 1);
        for (; next <= todayIndex + Number(owner.max_advance); next++)
          if (candidates.some((t) => available(next, t, s, b))) {
            f.date.value = isoDay(next);
            time = null;
            updateSlots();
            return;
          }
        $('#times').textContent = 'No available days left in the booking window.';
      };
    $('#reservation [type=submit]').disabled = !slots.includes(time);
    const chosen = $('#times [aria-pressed=true]');
    $('#times').scrollTop = chosen ? chosen.offsetTop - $('#times').offsetTop - 40 : 0;
  }
  $('#times').onclick = (e) => {
    const button = e.target.closest('[data-start]');
    if (!button) return;
    $('#slot-issue')?.remove();
    time = +button.dataset.start;
    for (const el of $('#times').children) el.setAttribute('aria-pressed', String(el === button));
    $('#reservation [type=submit]').disabled = false;
  };
  f.service.onchange = f.date.onchange = () => {
    $('#slot-issue')?.remove();
    time = null;
    updateSlots();
  };
  updateSlots();
  $('#cancel-form').onclick = () => (b ? showBooking(b) : dialog.close());
  for (const field of [f.client, f.phone])
    field.oninput = () => field.setCustomValidity(field.value.trim() ? '' : 'Complete this field.');
  form.onsubmit = (e) => {
    e.preventDefault();
    const s = getService(),
      n = dateIndex(f.date.value);
    if (time != null && (simulateConflict || !available(n, time, s, b))) {
      simulateConflict = false;
      conflict = { day: n, time };
      time = null;
      updateSlots();
      $('#slot-issue')?.remove();
      $('#times').insertAdjacentHTML(
        'beforebegin',
        '<div class="inline-problem" id="slot-issue" role="alert">' +
          icon('alert') +
          '<span>' +
          when(conflict.time) +
          ' is no longer available. Choose another time. Your details are still here.</span></div>',
      );
      $('#times button')?.focus({ preventScroll: true });
      return;
    }
    if (time == null) {
      time = null;
      updateSlots();
      return;
    }
    const id = b?.id ?? Math.max(0, ...visits.map((item) => item.id)) + 1;
    const amount = deposit(s);
    const payment =
      b?.booking_type_id === s.id
        ? b.payment
        : amount
        ? {
            method: 'cash',
            amount,
            createdDay: todayIndex,
            createdTime: sampleMinute(),
            status: f.cash.value === 'paid' ? 'completed' : 'pending',
          }
        : null;
    const next = {
      id,
      createdDay: b?.createdDay ?? todayIndex,
      day: n,
      start: time,
      booking_type_id: s.id,
      booking_type: s.name,
      description: f.notes.value.trim(),
      name: f.client.value.trim(),
      email: f.email.value.trim(),
      phone: f.phone.value.trim(),
      status: b?.status || 'approved',
      amount: s.price,
      minutes: s.duration,
      buffer: defaultBuffer(s),
      color:
        b?.color ||
        visits.find((item) => item.email.toLowerCase() === f.email.value.trim().toLowerCase())?.color ||
        ['rose', 'lilac', 'mist', 'honey', 'aqua'][id % 5],
      payment,
    };
    if (b) Object.assign(b, next);
    else visits.push(next);
    commit(b ? 'Changes saved' : 'Booking added · Preview only', next);
  };
}
if (entryHash === '#new') {
  history.replaceState(null, '', location.pathname + location.search);
  openBookingForm();
}
