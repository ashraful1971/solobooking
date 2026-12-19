// Adapt the shared records to the day tour's original timeline format.
const appts = visits
  .filter((b) => holdsTime(b) && b.day >= 16)
  .sort(chronological)
  .map((b) => [b.day, b.start, b.minutes, b.name, titleOf(b), b.amount / 100, b.color, b]);
let cursor = resume?.cursor ?? 16,
  month = resume?.month ?? 11;
window.addEventListener('pagehide', () => rememberDay({ cursor, month }));
const pending = (b) => b[7].status === 'pending';
const reviewItem = appts.find(pending) || appts.find((b) => b[7].id === 5);
function openBookings(hash = '') {
  location.href = $('[data-page="bookings.html"]').href + hash;
}
const unfinished = (b, now) => b[0] > 16 || (b[0] === 16 && b[1] + b[2] > now);
const valid = (n, t, d = 60) =>
  withinHours(n, t, d) && appts.every((b) => b[0] !== n || b[1] + b[2] <= t || b[1] >= t + d);

const status = (b) =>
  pending(b) ? '<span class="badge amber">Pending</span>' : '<span class="badge green">Confirmed</span>';
const row = (b, full = false) =>
  '<button class="booking" data-do="view-' +
  appts.indexOf(b) +
  '"><span class="stamp">' +
  (full ? format(b[0]) : when(b[1])) +
  '<small>' +
  (full ? when(b[1]) : b[2] + ' min') +
  '</small></span><span class="av ' +
  b[6] +
  '">' +
  escapeText(init(b[3])) +
  '</span><span class="person"><b>' +
  escapeText(b[3]) +
  '</b><small>' +
  escapeText(b[4]) +
  '</small></span>' +
  status(b) +
  '<span class="price">' +
  priceLabel(b[7].amount) +
  '</span>' +
  icon('right') +
  '</button>';
let featured;
function updateBooking(now) {
  const booking = appts.find((b) => unfinished(b, now) && !pending(b));
  if (!booking) {
    const changed = featured !== null;
    featured = null;
    $('.eyebrow').dataset.state = 'later';
    $('#phase').textContent = 'All caught up';
    $('#countdown').textContent = '';
    $('.next h2').textContent = 'No upcoming sessions';
    $('.next .info').hidden = true;
    $('.hero-actions [data-do]').hidden = true;
    return changed;
  }
  $('.next .info').hidden = false;
  $('.hero-actions [data-do]').hidden = false;
  const [date, start, duration, name, service] = booking;
  const remaining = (date - 16) * 1440 + start - now;
  const active = remaining <= 0;
  const state = active ? 'active' : remaining < 10 ? 'imminent' : remaining <= 30 ? 'soon' : 'later';
  const label = active ? 'In progress' : 'Up next';
  const countdown = active
    ? remaining + duration + ' min left'
    : date > 16
    ? date === 17
      ? 'tomorrow'
      : 'on ' + format(date)
    : 'in ' + remaining + ' min';
  const greeting = now < 720 ? 'Good morning' : now < 1080 ? 'Good afternoon' : 'Good evening';
  if ($('#greeting').textContent !== greeting) $('#greeting').textContent = greeting;
  if ($('.eyebrow').dataset.state !== state) $('.eyebrow').dataset.state = state;
  if ($('#phase').textContent !== label) $('#phase').textContent = label;
  if ($('#countdown').textContent !== countdown) $('#countdown').textContent = countdown;
  if (featured === booking) return false;
  featured = booking;
  $('.next h2').textContent = name;
  const end = start + duration;
  const from = start < 720 && end >= 720 ? when(start) : when(start).slice(0, -3);
  $('.next time').textContent = from + ' – ' + when(end);
  $('.next .service').textContent = service;
  $('.hero-actions [data-do]').dataset.do = 'view-' + appts.indexOf(booking);
  return true;
}
function render() {
  $('#owner-name').textContent = firstName();
  $('.hours small').textContent = hoursText(windowsOn(cursor));
  const activeDate = document.activeElement?.dataset.day;
  const visits = appts.filter((b) => b[0] === 16);
  $('#play-day').hidden = !visits.length;
  const minutes = visits.reduce((total, b) => total + b[2], 0);
  $('#summary').textContent =
    visits.length +
    (visits.length === 1 ? ' booking today · ' : ' bookings today · ') +
    duration(minutes) + ' with clients';
  if (!visits.length) $('#summary').textContent = 'No bookings scheduled for today';
  const first = new Date(2026, month, 1, 12);
  $('#month').textContent = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const offset = (first.getDay() + 6) % 7;
  const start = Math.round((first - day(1)) / 86400000) + 1 - offset;
  const count = 7 * Math.ceil((new Date(2026, month + 1, 0).getDate() + offset) / 7);
  $('#grid').innerHTML =
    ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((s) => '<span>' + s + '</span>').join('') +
    Array.from({ length: count }, (_, i) => {
      const d = start + i,
        date = day(d),
        num = appts.filter((b) => b[0] === d).length,
        busy = num > 0;
      const tip = busy
        ? num + ' booking' + (num === 1 ? '' : 's')
        : !openDay(d)
        ? 'Closed'
        : 'No bookings';
      return (
        '<button data-day="' +
        d +
        '" data-hint="' +
        tip +
        '" aria-label="' +
        format(d) +
        ', ' +
        tip +
        '" aria-pressed="' +
        (cursor === d) +
        '" class="' +
        (busy ? 'busy ' : '') +
        (d === 16 ? 'actual ' : '') +
        (date.getMonth() !== first.getMonth() ? 'faint' : !openDay(d) ? 'off' : '') +
        '">' +
        date.getDate() +
        '</button>'
      );
    }).join('');
  if (activeDate) $('#grid [data-day="' + activeDate + '"]')?.focus({ preventScroll: true });
  const now = sampleMinute();
  updateBooking(now);
  renderAgenda(now);
}
function renderAgenda(now) {
  const focused = $('#rows :focus')?.dataset.do;
  const list = appts.filter((b) => b[0] === cursor && (cursor !== 16 || (b !== featured && b[1] > now)));
  $('#agenda-title').textContent = cursor === 16 ? 'Later today' : format(cursor);
  $('#rows').innerHTML =
    list
      .map((b, i) => {
        const p = list[i - 1],
          gap = p ? b[1] - p[1] - p[2] : 0;
        return (
          (gap
            ? '<button class="gap" data-do="gap-' +
              (p[1] + p[2]) +
              '-' +
              b[1] +
              '"><span>' +
              icon('plus') +
              (gap >= 60 ? Math.floor(gap / 60) + 'h ' : '') +
              (gap % 60 ? (gap % 60) + 'm ' : '') +
              'open<span class="gap-detail"> · ' +
              when(p[1] + p[2]) +
              ' – ' +
              when(b[1]) +
              '</span></span></button>'
            : '') + row(b)
        );
      })
      .join('') ||
    '<div class="empty">' +
      (cursor === 16 ? 'No more bookings today' : 'No bookings for this day') +
      '</div>';
  if (focused) {
    const target = $('#rows [data-do="' + focused + '"]') || $('.hero-actions [data-do]');
    target.focus({ preventScroll: true });
  }
}

let clockTimer;
function syncClock() {
  clearTimeout(clockTimer);
  if (document.hidden) return;
  const now = sampleMinute();
  if (updateBooking(now) && cursor === 16) renderAgenda(now);
  // Align each tick to elapsed time so returning from a sleeping tab skips missed minutes.
  if (now < 1439) clockTimer = setTimeout(syncClock, minuteMs - (elapsed() % minuteMs));
}
$('#coast').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  $('#detail-tip').hidden = true;
  if (btn.dataset.day) {
    const transition = captureDay();
    cursor = +btn.dataset.day;
    month = day(cursor).getMonth() + (day(cursor).getFullYear() - 2026) * 12;
    render();
    animateDay(transition);
    return;
  }
  const [act, index, end] = (btn.dataset.do || '').split('-');
  switch (act) {
    case 'range':
      toggleRange($('#ranges').hidden);
      break;
    case 'period':
      choosePeriod(index);
      break;
    case 'breakdown':
      showBreakdown();
      break;
    case 'approve':
    case 'undo':
      setReview(act === 'approve');
      break;
    case 'settings':
      toggleSettings($('#settings').hidden);
      break;
    case 'next':
    case 'prev':
    case 'today': {
      const transition = captureDay();
      if (act === 'today') {
        month = 11;
        cursor = 16;
      } else month += act === 'next' ? 1 : -1;
      render();
      animateDay(transition);
      break;
    }
    case 'all':
      openBookings('#all');
      break;
    case 'close':
      dialog.close();
      break;
    case 'view': {
      const b = appts[index];
      const controls = pending(b)
        ? '<p class="preview-notice">Preview only. No email will be sent.</p><button class="primary" data-do="approve">' +
          icon('check') +
          'Confirm booking</button>'
        : '<button class="primary" data-do="close">' +
          ($('#tour').open ? 'Back to day preview' : 'Back to dashboard') +
          '</button>';
      modal(
        escapeText(b[3]),
        '<p>' +
          escapeText(b[4]) +
          '</p><dl><dt>Date</dt><dd>' +
          format(b[0]) +
          '</dd><dt>Time</dt><dd>' +
          when(b[1]) +
          ' – ' +
          when(b[1] + b[2]) +
          '</dd><dt>Price</dt><dd>' +
          priceLabel(b[7].amount) +
          '</dd><dt>Status</dt><dd>' +
          status(b) +
          '</dd></dl>' +
          controls,
      );
      break;
    }
    case 'gap':
    case 'new': {
      if (act === 'new') {
        openBookings('#new');
        break;
      }
      const date = btn.closest('#tour') ? 16 : cursor;
      const duration = index ? Math.min(60, +end - +index) : 60;
      const slots = Array.from({ length: 48 }, (_, i) => i * 30).filter(
        (t) => valid(date, t, duration) && (!index || (t >= +index && t + duration <= +end)),
      );
      modal(
        'New booking',
        '<p>' +
          format(date) +
          ' · ' +
          duration +
          ' min</p><div class="slots">' +
          (slots.map((t) => '<button data-do="slot-' + t + '">' + when(t) + '</button>').join('') ||
            'No open times') +
          '</div><small>Sample schedule only. Nothing will be saved.</small>',
      );
      break;
    }
    case 'slot':
      dialog.close();
      if ($('#tour').open) $('#tour').close();
      message(when(+index) + ' selected · Preview only');
      break;
    case 'hours':
      location.href = $('[data-page="settings.html"]').href + '#availability';
      break;
  }
});
render();
document.addEventListener('visibilitychange', syncClock);
window.addEventListener('pageshow', syncClock);
syncClock();

function renderAttention() {
  const item = reviewItem;
  const open = item && pending(item);
  $('.pending').classList.toggle('resolved', !open);
  if (!item) {
    $('.pending').innerHTML =
      '<div class="line section-heading"><h2>' +
      icon('check') +
      'All caught up</h2></div><p>No bookings need your attention.</p>';
    return;
  }
  const [date, start, , name, , , color, b] = item;
  const time = (date === 17 ? 'Tomorrow' : date === 16 ? 'Today' : format(date)) + ' at ' + when(start);
  const heading =
    '<div class="line section-heading"><h2>' +
    icon(open ? 'bell' : 'check') +
    (open ? 'Needs attention' : 'All caught up') +
    '</h2>' +
    (open ? '<span class="counter">1</span>' : '') +
    '</div>';
  $('.pending').innerHTML =
    heading +
    (open
      ? '<button id="review" data-do="view-' +
        appts.indexOf(item) +
        '"><span class="av ' +
        color +
        '">' +
        escapeText(init(name)) +
        '</span><span><b>' +
        escapeText(name) +
        '</b><small>' +
        time +
        '</small></span>' +
        status(item) +
        icon('right') +
        '</button>'
      : '<div class="result"><span class="av">' +
        icon('check') +
        '</span><span><b>' +
        escapeText(name) +
        ' confirmed</b><small>' +
        time +
        '</small></span>' +
        (b.payment?.status === 'completed' ? '' : '<button class="plain" data-do="undo">Undo</button>') +
        '</div>');
}
renderAttention();
function setReview(done) {
  if (!reviewItem) return;
  reviewItem[7].status = done ? 'approved' : 'pending';
  storeVisits();
  if (dialog.open) dialog.close();
  renderAttention();
  render();
  $('.pending button')?.focus({ preventScroll: true });
  if (done) celebrateReview();
}

function showTip(anchor, content, x) {
  const tip = $('#detail-tip');
  tip.innerHTML = content;
  tip.hidden = false;
  const box = anchor.getBoundingClientRect();
  const center = x ?? (box.left + box.right) / 2;
  const left = Math.max(10, Math.min(innerWidth - tip.offsetWidth - 10, center - tip.offsetWidth / 2));
  const top = box.top - tip.offsetHeight - 10;
  tip.style.left = left + 'px';
  tip.style.top = (top < 44 ? box.bottom + 8 : top) + 'px';
}
function dismissTip() {
  $('#detail-tip').hidden = true;
}
for (const name of ['pointerover', 'focusin']) {
  $('#grid').addEventListener(name, (e) => {
    const btn = e.target.closest('[data-day]');
    if (btn && (name === 'pointerover' || btn.matches(':focus-visible'))) showTip(btn, btn.dataset.hint);
  });
}
for (const name of ['pointerout', 'focusout']) $('#grid').addEventListener(name, dismissTip);
window.addEventListener('scroll', dismissTip, true);
window.addEventListener('resize', dismissTip);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') dismissTip();
});
