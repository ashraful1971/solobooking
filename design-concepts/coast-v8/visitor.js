// Shared interaction model for three layouts. All bookings and payments are simulated.
(() => {
  const host = document.getElementById('solo-booking');
  const root = host.attachShadow({ mode: 'open' });
  const $ = (s) => root.querySelector(s);
  const el = (s) => document.querySelector(s);
  const review = !!el('.review');
  const styles = ['coast', 'bloom', 'tempo'];
  let design = [options.get('style'), owner.form_design, 'coast'].find((x) => styles.includes(x));
  let scene = options.get('scene') || '';
  const e = escapeText,
    business = owner.business_name || owner.name;
  const zone = owner.business_timezone,
    local = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const glyphs = {
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l3 2',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    prev: 'm15 6-6 6 6 6',
    next: 'm9 6 6 6-6 6',
    down: 'm6 9 6 6 6-6',
    calendar:
      'M4 7q0-2 2-2h12q2 0 2 2v12q0 2-2 2H6q-2 0-2-2zM8 3v4m8-4v4M4 10h16M8 14h.3m3.7 0h.3m-4.3 3h.3',
    check: 'm5 12 5 5L20 7',
    globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18',
    card: 'M3 7q0-2 2-2h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2ZM3 10h18M7 15h3',
    lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4m-4 4v2',
    edit: 'm15 5 4 4M4 16l13-13 4 4L8 20l-5 1Z',
    back: 'M20 12H4m6-6-6 6 6 6',
    cash: 'M2 6h20v12H2zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12h.2M19 12h.2',
    download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
    mail: 'M3 5h18v14H3zM3 5l9 8 9-8',
    info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 11v5m0-9v.25',
    sparkle: 'M12 2C11 9 9 11 2 12c7 1 9 3 10 10 1-7 3-9 10-10-7-1-9-3-10-10Z',
  };
  const icon = (id) =>
    `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${glyphs[id]}"/></svg>`;
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  const mark = () =>
    `<svg class="brandmark" aria-hidden="true" viewBox="0 0 48 48">${
      design === 'coast'
        ? `<circle cx="24" cy="24" r="24" fill="#204f45"/><path fill="#ffc396" d="M13 23a11 11 0 0 1 22 0Z"/><g stroke="#fff2da" stroke-width="1.45" fill="none" stroke-linecap="round"><path d="M8 26q8-3 16 0t16 0M11 30q6-2 13 0t13 0M16 34q3-1 8 0t8 0"/></g>`
        : design === 'bloom'
        ? `<g fill="currentColor">${repeat(
            8,
            (i) => `<ellipse cx="24" cy="13" rx="5.8" ry="11" transform="rotate(${i * 45} 24 24)"/>`,
          )}</g><circle cx="24" cy="24" r="5" fill="#ffd7bc"/>`
        : `<rect width="48" height="48" rx="14" fill="currentColor"/><g stroke="white" stroke-linecap="round" stroke-width="4.3"><path d="M12 29 19 17M20 31l9-15M29 30l6-10"/></g>`
    }</svg>`;
  // Shape and color use stable service IDs, independent of the service name and language.
  function motif(s) {
    const type = (Number(s.id) - 1) % 4;
    const drawing = [
      repeat(
        6,
        (i) => `<ellipse cx="20" cy="20" rx="6.2" ry="16" transform="rotate(${i * 30} 20 20)"/>`,
      ),
      repeat(
        5,
        (i) => `<ellipse cx="${15 + i * 2.5}" cy="20" rx="10" ry="14" transform="rotate(36 20 20)"/>`,
      ),
      repeat(
        4,
        (i) =>
          `<rect x="8" y="8" width="24" height="24" rx="5" transform="rotate(${45 + i * 12} 20 20)"/>`,
      ),
      repeat(
        4,
        (i) =>
          `<path d="M20 3Q20 20 37 20Q20 20 20 37Q20 20 3 20Q20 20 20 3Z" transform="rotate(${
            i * 15
          } 20 20)"/>`,
      ),
    ][type];
    const petals = [9, 6, 12, 5][type];
    const flower = `<g transform="rotate(${type * 17 + 8} 20 20)">${repeat(
      petals,
      (i) =>
        `<ellipse cx="20" cy="11" rx="${[3.3, 5.6, 2.2, 6.6][type]}" ry="${
          type === 3 ? 8 : 9
        }" transform="rotate(${(360 * i) / petals} 20 20)"/>`,
    )}<circle cx="20" cy="20" r="4" fill="#fff8ec"/></g>`;
    return `<span class="motif tone${type}" aria-hidden="true"><svg viewBox="0 0 40 40">${
      design === 'bloom' ? flower : drawing
    }</svg></span>`;
  }
  const brand = () => `<div class="brand">${mark()}<b>${e(business)}</b></div>`;
  const btn = (act, text, cls = '', attrs = '') =>
    `<button type="button" class="${cls}" data-act="${act}" ${attrs}>${text}</button>`;
  const labeled = (act, symbol, label, attrs = '') =>
    btn(act, icon(symbol), 'square', `aria-label="${label}" title="${label}" ${attrs}`);
  const control = (act, key) => `data-act="${act}" data-id="${key}"`;
  let list,
    step,
    service,
    byDate,
    keys,
    date,
    slot,
    fields,
    method,
    notice,
    invalid,
    locked,
    discarded,
    blockedSlot;
  let hour24 = false,
    tz = zone,
    declined = false;
  const keyDay = (k) => new Date(k + 'T12:00:00Z');
  const shift = (k, n) => new Date(+keyDay(k) + n * 86400000).toISOString().slice(0, 10);
  const fmt = (k, opts) => keyDay(k).toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });
  const pretty = (k) => fmt(k, { weekday: 'long', month: 'long', day: 'numeric' });
  const zoneName = (z) => z.split('/').at(-1).replaceAll('_', ' ');
  const stamp = (ms, z) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: z });
  const timeText = (ms, z = tz) =>
    new Date(ms).toLocaleTimeString('en-US', {
      timeZone: z,
      hour: hour24 ? '2-digit' : 'numeric',
      minute: '2-digit',
      hourCycle: hour24 ? 'h23' : 'h12',
    });
  function timeRange(s, z = tz) {
    const end = s.ms + service.duration * 60000;
    return (
      timeText(s.ms, z) +
      ' – ' +
      timeText(end, z) +
      (stamp(end, z) !== stamp(s.ms, z) ? ' (+1 day)' : '')
    );
  }
  const wall = new Intl.DateTimeFormat('sv-SE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: zone,
  });
  function toInstant(n, t) {
    const utc = Date.UTC(2026, 11, n, 0, t);
    let guess = utc;
    for (let i = 0; i < 2; i++) guess += utc - Date.parse(wall.format(guess).replace(' ', 'T') + 'Z');
    return guess;
  }
  const dateKeyFormat = (z) => new Intl.DateTimeFormat('sv-SE', { timeZone: z });
  const two = (n) => String(n).padStart(2, '0');
  function availability() {
    byDate = new Map();
    const convert = dateKeyFormat(tz);
    const end = todayIndex + Math.min(Number(owner.max_advance), 366);
    if (scene !== 'unavailable')
      for (let n = todayIndex; n <= end; n++) {
        const busy = visits.filter((b) => holdsTime(b) && b.day === n);
        for (const [from, to] of windowsOn(n)) {
          for (let t = from; t + service.duration <= to; t += 15) {
            if ((n - todayIndex) * 1440 + t < sampleMinute() + Number(owner.min_notice) * 60) continue;
            if (
              busy.some(
                (b) =>
                  t < b.start + b.minutes + b.buffer &&
                  t + service.duration + defaultBuffer(service) > b.start,
              )
            )
              continue;
            const ms = toInstant(n, t);
            if (ms === blockedSlot) continue;
            const key = convert.format(ms);
            if (!byDate.has(key)) byDate.set(key, []);
            byDate.get(key).push({ n, t, ms });
          }
        }
      }
    keys = [...byDate.keys()];
    date = keys[0];
  }
  const charge = () => Math.min(service.price, deposit(service));
  const methods = () =>
    charge() > 0 && scene !== 'blocked'
      ? [
          ...(owner.accept_cash ? ['cash'] : []),
          ...(owner.cardReady || ['card', 'declined'].includes(scene) ? ['stripe'] : []),
        ]
      : [];
  function choose(s) {
    service = s;
    slot = null;
    step = 'time';
    invalid = {};
    notice = '';
    method = methods()[0] || '';
    availability();
  }
  function reset() {
    declined = scene === 'declined';
    fields = { name: '', email: '', phone: '', description: '' };
    notice = '';
    invalid = {};
    service = null;
    slot = null;
    locked = false;
    discarded = false;
    blockedSlot = null;
    method = '';
    list = services.filter((s) => s.active);
    if (scene === 'empty') list = [];
    if (scene === 'single') list = list.slice(0, 1);
    step = ['error', 'loading'].includes(scene) ? scene : list.length ? 'services' : 'empty';
    if (
      step === 'services' &&
      (list.length === 1 ||
        design === 'tempo' ||
        [
          'time',
          'details',
          'free',
          'card',
          'declined',
          'success',
          'manage',
          'conflict',
          'unavailable',
          'blocked',
        ].includes(scene))
    ) {
      choose((scene === 'free' ? list.find((s) => !s.price) : list[0]) || list[0]);
      if (
        date &&
        ['details', 'free', 'card', 'declined', 'success', 'manage', 'conflict'].includes(scene) &&
        (!charge() || method)
      ) {
        if (['success', 'manage'].includes(scene)) {
          date =
            keys.find(
              (k) =>
                byDate.get(k)[0].ms - toInstant(todayIndex, sampleMinute()) >=
                Number(owner.cancel_cutoff_hours) * 3600000,
            ) || date;
        }
        slot = byDate.get(date)[0];
        step = ['details', 'free'].includes(scene) ? 'details' : scene;
        if (!['details', 'free'].includes(scene))
          fields = {
            name: 'Sam Rivera',
            email: 'sam@example.com',
            phone: '+1 202 555 0140',
            description: '',
          };
        if (scene === 'card' || declined) {
          method = 'stripe';
          step = charge() ? 'card' : 'details';
        }
        if (scene === 'conflict') conflict();
      }
    }
  }
  function conflict() {
    blockedSlot = slot.ms;
    const old = date;
    slot = null;
    step = 'time';
    availability();
    if (byDate.has(old)) date = old;
    notice = 'That time was just booked. Choose another time. Your details are saved here.';
  }
  function price(s) {
    return e(priceLabel(s.price));
  }
  function serviceCards() {
    return `<div class="services">${list
      .map(
        (s) => `<button type="button" ${control('choose', s.id)} class="service tone${
          (s.id - 1) % 4
        }">${motif(s)}
 <span class="service-copy"><b>${e(s.name)}</b>${
   s.description ? `<span class="desc">${e(s.description)}</span>` : ''
 }<span class="facts">${icon('clock')}${duration(s.duration)}<i></i><strong>${price(
   s,
 )}</strong></span></span><span class="go">${icon(
   design === 'bloom' ? 'arrow' : 'next',
 )}</span></button>`,
      )
      .join('')}</div>`;
  }
  const back = (target, label) => btn(target, icon('back') + label, 'back');
  const steps = () => {
    const i = step === 'services' ? 0 : step === 'time' ? 1 : 2;
    return `<nav aria-label="Booking progress" class="steps">${['Service', 'Date & time', 'Your details']
      .map((label, j) => {
        const content = `<i>${j < i ? icon('check') : j + 1}</i>${label}`;
        return (
          (j ? '<em></em>' : '') +
          (j < i && step !== 'card' && (j || list.length > 1)
            ? btn(j ? 'time' : 'services', content, 'done')
            : `<span ${j === i ? 'aria-current="step"' : j < i ? 'class="done"' : ''}>${content}</span>`)
        );
      })
      .join('')}</nav>`;
  };
  const info = (text) => `<div class="info" role="status">${icon('info')}<span>${e(text)}</span></div>`;
  function summary() {
    if (!service) return '';
    const canEdit = ['details', 'time'].includes(step);
    return `<div class="summary"><div class="item">${icon('sparkle')}<span><b>${e(
      service.name,
    )}</b><small>${duration(service.duration)} · ${price(service)}</small></span>${
      canEdit && list.length > 1 ? labeled('services', 'edit', 'Change service') : ''
    }</div>
 ${
   slot
     ? `<div class="item">${icon('calendar')}<span><b>${pretty(date)}</b><small>${timeRange(
         slot,
       )}<br> ${e(zoneName(tz))} time</small>${
         zone === tz
           ? ''
           : `<small>${fmt(isoDay(slot.n), {
               weekday: 'short',
               day: 'numeric',
               month: 'short',
             })} · ${timeText(slot.ms, zone)} in ${e(zoneName(zone))}</small>`
       }</span>${canEdit ? labeled('time', 'edit', 'Change date and time') : ''}</div>`
     : ''
 }</div>`;
  }
  function sidebar() {
    return `<aside class="side">${brand()}<div class="intro"><h1>Book with <br>${e(firstName())}</h1>${
      !service && owner.bio ? `<p>${e(owner.bio)}</p>` : ''
    }</div>${summary()}<div class="land" aria-hidden="true"></div></aside>`;
  }

  const title = (text) => `<h2 tabindex="-1">${text}</h2>`;
  const section = (t) => `<div class="section">${title(t)}</div>`;
  const navDays = (prev, next) =>
    `<div class="nav">${labeled(
      'earlier',
      'prev',
      'Earlier dates',
      prev ? `data-id="${prev}"` : 'disabled',
    )}${labeled('later', 'next', 'Later dates', next ? `data-id="${next}"` : 'disabled')}</div>`;
  const tempo = () => design === 'tempo';
  function dayButton(k, strip = false) {
    const count = byDate.get(k)?.length;
    return `<button type="button" ${control('date', k)} aria-label="${pretty(k)}, ${
      count ? count + ' available' : 'unavailable'
    }" aria-pressed="${k === date}" ${count ? '' : 'disabled'}>${
      strip ? `<small>${fmt(k, { weekday: 'short' })}</small>` : ''
    }${Number(k.slice(-2))}${strip && count ? '<i></i>' : ''}</button>`;
  }
  function datePicker() {
    if (tempo()) {
      const start = shift(keys[0], Math.floor((keyDay(date) - keyDay(keys[0])) / 604800000) * 7);
      const last = shift(start, 6);
      const month =
        fmt(start, { month: 'long' }) +
        (last.slice(0, 7) === start.slice(0, 7) ? '' : ' – ' + fmt(last, { month: 'long' }));
      return `<div class="line"><b>${month} ${last.slice(0, 4)}</b>${navDays(
        keys.filter((k) => k < start).at(-1),
        keys.find((k) => k > last),
      )}</div>
  <div class="strip">${repeat(7, (i) => dayButton(shift(start, i), true))}</div>`;
    }
    const first = date.slice(0, 7) + '-01',
      len = new Date(Date.UTC(+date.slice(0, 4), +date.slice(5, 7), 0)).getUTCDate();
    return `<div class="line"><b>${fmt(date, { month: 'long', year: 'numeric' })}</b>${navDays(
      keys.filter((k) => k < first).at(-1),
      keys.find((k) => k > shift(first, len - 1)),
    )}</div>
 <div class="month">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
   .map((d) => `<small>${d}</small>`)
   .join('')}${repeat((keyDay(first).getUTCDay() + 6) % 7, () => '<span></span>')}${repeat(len, (i) =>
   dayButton(shift(first, i)),
 )}</div>`;
  }
  function slotButtons(k, limit) {
    const records = byDate.get(k).slice(0, limit);
    const clock = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' });
    let group = '';
    return `<div class="slots">${records
      .map((t) => {
        const h = Number(clock.format(t.ms));
        const part = h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
        const label = records.length > 8 && part !== group ? `<small>${part}</small>` : '';
        group = part;
        return (
          label +
          btn(
            'slot',
            timeText(t.ms),
            'time',
            `data-id="${t.ms}" data-day="${k}" aria-label="${pretty(k)}, ${timeText(t.ms)}"`,
          )
        );
      })
      .join('')}</div>`;
  }
  function slots() {
    const times = byDate.get(date),
      next = keys.find((k) => k > date);
    return `<div class="line slots-title"><b aria-live="polite">${fmt(date, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })}</b><div class="format">${[12, 24]
      .map((n) => btn('format', n + 'h', '', `data-id="${n}" aria-pressed="${hour24 === (n === 24)}"`))
      .join('')}</div></div>
 ${slotButtons(date)}
 ${
   times.length < 4 && next
     ? `<div class="more-times"><div class="line"><b>${fmt(next, {
         weekday: 'short',
         day: 'numeric',
         month: 'short',
       })}</b>${btn('date', 'View all' + icon('arrow'), 'more', `data-id="${next}"`)}</div>${slotButtons(
         next,
         4,
       )}</div>`
     : ''
 }`;
  }
  function zonePicker() {
    const values = [
      ...new Set([
        zone,
        local,
        'America/Los_Angeles',
        'America/New_York',
        'Europe/London',
        'Europe/Paris',
        'Asia/Dhaka',
        'Asia/Tokyo',
        'Australia/Sydney',
        'UTC',
      ]),
    ];
    const offset = new Intl.DateTimeFormat('en', { timeZone: tz, timeZoneName: 'shortOffset' })
      .formatToParts(byDate.get(date)[0].ms)
      .find((p) => p.type === 'timeZoneName').value;
    return `<label class="zone">${icon('globe')}${e(zoneName(tz))} (${offset}) ${icon(
      'down',
    )}<select aria-label="Display time zone" id="timezone">${values
      .map(
        (z) =>
          `<option value="${e(z)}" ${tz === z ? 'selected' : ''}>${e(z.replaceAll('_', ' '))}${
            z === zone ? ' · Studio' : ''
          }${z === local ? ' · Your time' : ''}</option>`,
      )
      .join('')}</select></label>`;
  }
  function timeView() {
    const selector = tempo()
      ? `<div class="choose-bar">${motif(service)}<span><b>${e(service.name)}</b><small>${duration(
          service.duration,
        )} · ${price(service)}</small></span>${
          list.length > 1 ? btn('services', 'Change ' + icon('down'), 'change') : ''
        }</div>`
      : '';
    const heading = section(tempo() ? 'Book a time' : 'Choose a date & time');
    if ((charge() && !method) || !date)
      return (
        heading +
        selector +
        `<div class="message">${icon('calendar')}<h3>${
          !date ? 'No times available' : 'Online booking is unavailable'
        }</h3><p>Contact ${e(firstName())} to arrange a time.</p><a href="mailto:${e(
          owner.admin_email,
        )}">${e(owner.admin_email)}</a>${
          list.length > 1 ? back('services', 'Other services') : ''
        }</div>`
      );
    return (
      heading +
      selector +
      (notice ? info(notice) : '') +
      `<div class="schedule"><div class="days">${datePicker()}</div><div class="hours">${slots()}</div></div>
 <div class="bottom">${zonePicker()}${
   !tempo() && design === 'bloom' && list.length > 1 ? back('services', 'Services') : ''
 }</div>`
    );
  }
  function field(key, label, type, ac, max, wide = false) {
    return `<label class="field ${
      wide ? 'wide' : ''
    }">${label}<input name="${key}" type="${type}" required maxlength="${max}" autocomplete="${ac}" value="${e(
      fields[key],
    )}" ${invalid[key] ? `aria-invalid="true" aria-describedby="err-${key}"` : ''}>${
      invalid[key] ? `<small class="error" id="err-${key}">${invalid[key]}</small>` : ''
    }</label>`;
  }
  const amountText = () =>
    method === 'stripe' && charge() < service.price
      ? `${dollars(charge())} now · ${dollars(service.price - charge())} at your appointment`
      : service.price && method !== 'stripe'
      ? `${price(service)} at your appointment`
      : service.price
      ? `${price(service)} now`
      : 'No payment needed';
  function payment() {
    const choices = methods();
    if (!choices.length) return '';
    return `<fieldset><legend>Payment</legend><div class="methods">${choices
      .map(
        (m) =>
          `<label>${icon(m === 'cash' ? 'cash' : 'card')}${
            m === 'cash' ? 'Pay in person' : 'Pay by card'
          }<input name="method" type="radio" value="${m}" ${m === method ? 'checked' : ''}></label>`,
      )
      .join('')}</div></fieldset>`;
  }
  function form() {
    return (
      section('Your details') +
      `<form novalidate>
 <div class="fields">${field('name', 'Full name', 'text', 'name', 150, true)}${field(
   'email',
   'Email',
   'email',
   'email',
   254,
 )}${field('phone', 'Phone', 'tel', 'tel', 30)}
 <label class="wide field">Message <span>(optional)</span><textarea rows="2" name="description" maxlength="1200">${e(
   fields.description,
 )}</textarea></label></div>
 ${payment()}<div class="bill" aria-live="polite">${amountText()}</div>
 <button type="submit" class="primary">${
   method === 'stripe' ? 'Continue to payment' : 'Confirm booking'
 } ${icon('arrow')}</button>
 <div class="bottom">${back(
   'time',
   'Date & time',
 )}<small>Preview only · Use sample details</small></div></form>`
    );
  }
  function checkout() {
    return (
      section('Pay by card') +
      `<div class="checkout"><p>${e(fields.name)} · ${e(fields.email)}</p>
 <div class="line"><span>Service total</span><b>${price(service)}</b></div>
 <div class="line"><span>Due at your appointment</span><b>${dollars(service.price - charge())}</b></div>
 <div class="line"><strong>Due now</strong><strong>${dollars(charge())}</strong></div></div>
 <div class="item sample-card">${icon(
   'card',
 )}<span><b>Demo card ···· 4242</b><small>Simulated checkout. No card will be charged.</small></span></div>
 ${declined ? info('Payment declined. Try again or go back to choose another payment method.') : ''}
 ${btn(
   'pay',
   icon('lock') + (declined ? 'Retry ' : 'Pay ') + dollars(charge()) + ' · Preview',
   'primary',
 )}${back('details', 'Your details')}`
    );
  }
  function finalView() {
    const cancel = step === 'cancel',
      manage = step === 'manage';
    const heading = discarded
      ? 'Booking cancelled'
      : cancel
      ? 'Cancel this booking?'
      : manage
      ? 'Your appointment'
      : 'You’re booked!';
    const cutoff = Number(owner.cancel_cutoff_hours || 0);
    const allowed =
      owner.allow_customer_cancel &&
      (slot.n - todayIndex) * 1440 + slot.t - sampleMinute() >= cutoff * 60;
    const msg = discarded
      ? 'This appointment has been removed from the preview.'
      : cancel
      ? 'You’ll give up this time. This action can’t be undone.'
      : manage
      ? allowed
        ? 'You can cancel this appointment here.'
        : 'Contact ' + owner.admin_email + ' for help with your booking.'
      : owner.redirect_url
      ? 'Your confirmation would open at ' + owner.redirect_url
      : owner.success_message || 'Thank you! Your booking is confirmed.';
    return `<div class="finish">${
      !manage && !cancel && !discarded ? `<div class="tick">${icon('check')}</div>` : ''
    }${title(heading)}<p>${e(msg)}</p>
 ${summary()}
 ${
   discarded
     ? ''
     : `<p>${
         method === 'stripe'
           ? dollars(charge()) +
             ' paid in this preview' +
             (charge() < service.price ? ' · ' + dollars(service.price - charge()) + ' left' : '')
           : amountText()
       }</p>`
 }
 ${
   discarded
     ? btn('restart', 'Book another session', 'primary')
     : cancel
     ? btn('keep', 'Keep booking', 'primary') + btn('confirm-cancel', 'Yes, cancel booking', 'danger')
     : manage
     ? (allowed ? btn('cancel', 'Cancel booking', 'danger') : '') +
       btn('return', 'Back to confirmation', 'back')
     : btn('download', 'Add to calendar' + icon('download'), 'primary') +
       `<div class="line">${btn('restart', 'Book another', 'back')}${btn(
         'manage',
         'Manage booking',
         'back',
       )}</div>`
 }
 <small>Preview only · No emails or real bookings</small></div>`;
  }
  function contents() {
    if (step === 'loading')
      return `<div class="skeleton" role="status">Loading services…${repeat(
        4,
        () => '<div></div>',
      )}${btn('restart', 'Show loaded form', 'back')}</div>`;
    if (step === 'error' || step === 'empty')
      return `<div class="message">${icon('calendar')}${title(
        step === 'error' ? 'Couldn’t load services' : 'No services available',
      )}<p>${
        step === 'error'
          ? 'Check your connection and try again.'
          : 'Contact ' + e(owner.admin_email) + ' to arrange a booking.'
      }</p>${step === 'error' ? btn('restart', 'Try again', 'primary') : ''}</div>`;
    if (step === 'services')
      return (
        section(design === 'bloom' ? 'Book a session' : 'Choose a service') +
        (design === 'bloom' ? `<p class="by">With ${e(owner.name)}</p>` : '') +
        serviceCards()
      );
    if (step === 'time') return timeView();
    if (step === 'details') return form();
    if (step === 'card') return checkout();
    return finalView();
  }
  function paint(focus = '', scroll = false) {
    const end = ['success', 'cancel', 'manage'].includes(step),
      coast = design === 'coast' && !end;
    const showSteps = coast && list.length > 1 && !['loading', 'error'].includes(step);
    const panel = $('.app');
    panel.className = `app ${design} ${step === 'time' ? 'picking' : ''} ${
      step === 'services' ? 'listing' : ''
    } ${end ? 'finished' : ''}`;
    panel.classList.toggle('flowing', scroll);
    panel.innerHTML = `<div class="frame">${
      coast ? sidebar() : `<header>${brand()}${tempo() ? `<span>${e(owner.name)}</span>` : ''}</header>`
    }
 <div class="content">${showSteps ? steps() : ''}${
   !end && service && (!tempo() || step !== 'time') ? `<div class="compact">${summary()}</div>` : ''
 }
 <div class="view">${contents()}</div></div></div>`;
    if (scroll && panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start' });
    if (focus) ($(focus) || $('h2'))?.focus({ preventScroll: !scroll });
    updateReview();
  }

  function download() {
    const iso = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace('.000', '');
    const clean = (s) =>
      String(s)
        .replace(/([\\,;])/g, '\\$1')
        .replace(/[\n\r]+/g, ' ');
    const record = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Solo Booking//V8 preview//EN',
      'BEGIN:VEVENT',
      'UID:' + slot.ms + '-' + service.id + '@example.com',
      'DTSTAMP:' + iso(Date.now()),
      'DTSTART:' + iso(slot.ms),
      'DTEND:' + iso(slot.ms + service.duration * 60000),
      'SUMMARY:Preview - ' + clean(service.name) + ' with ' + clean(owner.name),
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([record], { type: 'text/calendar;charset=utf-8' }));
    a.download = 'appointment-preview.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  let timer;
  function transition(button, to) {
    locked = true;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.innerHTML =
      '<i class="spinner"></i> ' + (to === 'card' ? 'Preparing checkout…' : 'Confirming…');
    timer = setTimeout(() => {
      locked = false;
      step = to;
      paint('h2', true);
    }, 520);
  }
  root.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (locked) return;
    const form = ev.target;
    invalid = {};
    for (const k of ['name', 'email', 'phone'])
      if (!fields[k].trim()) invalid[k] = 'Enter your ' + k + (k === 'phone' ? ' number' : '') + '.';
    if (fields.email && form.elements.email.validity.typeMismatch)
      invalid.email = 'Enter a valid email.';
    if (Object.keys(invalid).length) {
      paint('input[aria-invalid]', true);
      return;
    }
    transition(form.querySelector('[type=submit]'), method === 'stripe' ? 'card' : 'success');
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target;
    if (Object.hasOwn(fields, f.name)) {
      fields[f.name] = f.value;
      if (invalid[f.name]) {
        delete invalid[f.name];
        f.removeAttribute('aria-invalid');
        f.removeAttribute('aria-describedby');
        $('#err-' + f.name)?.remove();
      }
    }
  });
  root.addEventListener('change', (ev) => {
    if (locked) return;
    interacted = true;
    const f = ev.target;
    if (f.name === 'method') {
      method = f.value;
      declined = false;
      $('.bill').textContent = amountText();
      $('form .primary').innerHTML =
        (method === 'stripe' ? 'Continue to payment' : 'Confirm booking') + icon('arrow');
    }
    if (f.id === 'timezone') {
      const ms = byDate.get(date)[0].ms;
      tz = f.value;
      availability();
      if (byDate.has(stamp(ms, tz))) date = stamp(ms, tz);
      paint('#timezone');
    }
  });
  root.addEventListener('click', (event) => {
    const b = event.target.closest('button[data-act]');
    if (!b || locked) return;
    const { act, id } = b.dataset;
    switch (act) {
      case 'restart':
        start('');
        return;
      case 'choose':
        choose(list.find((s) => String(s.id) === id));
        break;
      case 'services':
        step = 'services';
        slot = null;
        service = null;
        break;
      case 'time':
        step = 'time';
        slot = null;
        notice = '';
        break;
      case 'format':
        hour24 = id === '24';
        paint('[data-act=format][aria-pressed=true]');
        return;
      case 'earlier':
      case 'later':
      case 'date':
        date = id;
        notice = '';
        paint('[data-act=date][aria-pressed=true]');
        return;
      case 'slot':
        date = b.dataset.day;
        slot = byDate.get(date).find((s) => s.ms === +id);
        step = 'details';
        notice = '';
        break;
      case 'pay':
        declined = false;
        transition(b, 'success');
        return;
      case 'details':
        declined = false;
        step = 'details';
        break;
      case 'download':
        download();
        return;
      case 'return':
        step = 'success';
        break;
      case 'keep':
      case 'manage':
        step = 'manage';
        break;
      case 'cancel':
        step = 'cancel';
        break;
      case 'confirm-cancel':
        discarded = true;
        step = 'manage';
        break;
      default:
        return;
    }
    paint('h2', true);
  });
  function updateReview() {
    document.body.dataset.style = design;
    const url = new URL(location.href);
    if (scene) url.searchParams.set('scene', scene);
    else url.searchParams.delete('scene');
    if (review || options.has('style')) url.searchParams.set('style', design);
    if (location.protocol !== 'file:') history.replaceState(null, '', url);
    if (!review) return;
    el('#scene').value = scene;
    document
      .querySelectorAll('[data-design]')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.design === design));
    const clean = new URL('booking.html', location.href);
    clean.search = url.search;
    el('#clean').href = clean;
  }
  function start(s) {
    clearTimeout(timer);
    interacted = false;
    scene = s;
    tz = zone;
    hour24 = false;
    reset();
    paint('h2', true);
  }
  if (review) {
    el('#scene').onchange = (ev) => start(ev.target.value);
    el('#reset').onclick = () => start('');
    const sizes = el('#sizes');
    const menu = (open) => {
      sizes.hidden = !open;
      el('#width').setAttribute('aria-expanded', open);
    };
    document.addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (b?.id === 'width') {
        menu(sizes.hidden);
        return;
      }
      if (!ev.target.closest('#sizes') || b?.dataset.size) menu(false);
      if (b?.dataset.design && !locked && b.dataset.design !== design) {
        design = b.dataset.design;
        if (!scene && !slot && step === 'services' && tempo()) choose(list[0]);
        else if (
          !scene &&
          step === 'time' &&
          list.length > 1 &&
          !slot &&
          !notice &&
          design !== 'tempo' &&
          !fields.name &&
          !interacted
        ) {
          step = 'services';
          service = null;
        }
        paint();
      }
      if (b?.dataset.size) {
        el('#stage').dataset.size = b.dataset.size;
        sizes
          .querySelectorAll('button')
          .forEach((node) => node.setAttribute('aria-pressed', node === b));
        el('#width').focus();
      }
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && !sizes.hidden) {
        menu(false);
        el('#width').focus();
      }
    });
    el('#stress').onchange = (ev) => el('#stage').classList.toggle('stress', ev.target.checked);
    sizes.querySelector('button').setAttribute('aria-pressed', 'true');
  }
  let interacted = false;
  root.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-act]')) interacted = true;
  });
  root.innerHTML =
    '<link rel="stylesheet" href="visitor.css"><div class="container" hidden><div class="app"></div></div>';
  $('link').onload = () => {
    $('.container').hidden = false;
  };
  reset();
  paint();
})();
