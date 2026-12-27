// Add a section, its fields and search terms here. The navigation, draft markers,
// validation routing and keyboard search all use the same index.
Object.assign(paths, {
  person: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2Z',
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z',
  form: 'M4 5q0-2 2-2h12q2 0 2 2v14q0 2-2 2H6q-2 0-2-2ZM8 8h8M8 12h8M8 16h4',
  safe: 'M5 10h14v10H5ZM8 10V7a4 4 0 0 1 8 0v3M12 14v2',
  tick: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 12l3 3 5-6',
});
const templates = {
  confirmation: [
    'Booking confirmation',
    'Your booking is confirmed',
    'Hi {customer_name},\n\nYour booking has been received. Here are your details:',
  ],
  reminder: [
    'Reminder',
    'Reminder: your upcoming booking',
    'Hi {customer_name},\n\nThis is a friendly reminder about your upcoming booking:',
  ],
  reschedule: [
    'Rescheduled booking',
    'Your booking has a new time',
    'Hi {customer_name},\n\nYour booking has moved to a new time:',
  ],
  cancellation: [
    'Cancellation',
    'Your booking has been cancelled',
    'Hi {customer_name},\n\nYour booking has been cancelled. Here is what was booked:',
  ],
};
const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const areas = [
  {
    group: 'Business',
    id: 'profile',
    label: 'Business profile',
    icon: 'person',
    intro: 'Your details, contact email and time zone.',
    view: profileView,
    fields: [
      ['name', 'Full name', 'owner personal'],
      ['business_name', 'Business name', 'company studio'],
      ['bio', 'Short bio', 'about description biography'],
      ['admin_email', 'Contact email', 'address admin'],
      ['business_timezone', 'Time zone', 'timezone city region location local time'],
    ],
  },
  {
    group: 'Business',
    id: 'payments',
    label: 'Payments',
    icon: 'card',
    intro: 'Choose how clients pay for your services.',
    view: paymentsView,
    fields: [
      ['currency', 'Currency', 'money dollar euro usd eur gbp aud inr chf cad pricing deposits prices'],
      ['accept_cash', 'Accept cash', 'pay in person appointment payment methods'],
      [
        'cardReady',
        'Card payments',
        'stripe connect publishable key secret webhook online API signing payment methods credit debit',
      ],
    ],
  },
  {
    group: 'Bookings',
    id: 'availability',
    label: 'Availability',
    icon: 'calendar',
    intro: 'Set your regular hours and make changes for specific dates.',
    view: availabilityView,
    fields: [
      [
        'availability',
        'Weekly hours',
        'work schedule opening working hours opening times weekdays weekends slots break lunch ' +
          weekdays.join(' '),
      ],
      [
        'exceptions',
        'Time off & custom hours',
        'holidays vacation block exceptions closed day leave days off custom dates',
      ],
    ],
  },
  {
    group: 'Bookings',
    id: 'rules',
    label: 'Booking rules',
    icon: 'clock',
    intro: 'Decide when clients can book or cancel.',
    view: rulesView,
    fields: [
      ['buffer_after', 'Buffer after sessions', 'gap recovery break minutes spacing'],
      ['min_notice', 'Minimum notice', 'lead time booking window'],
      ['max_advance', 'Maximum advance booking', 'window days limit future days ahead'],
      ['allow_customer_cancel', 'Allow cancellations', 'client cancel cancellation self service'],
      ['cancel_cutoff_hours', 'Cancellation deadline', 'cutoff policy'],
    ],
  },
  {
    group: 'Bookings',
    id: 'booking-form',
    label: 'Booking form',
    icon: 'form',
    intro: 'Choose a design and what happens after booking.',
    view: formView,
    fields: [
      ['form_design', 'Form design', 'booking style appearance theme layout coast tempo bloom'],
      ['success_message', 'Success message', 'confirmation thank you completed'],
      ['redirect_url', 'Redirect URL', 'link website destination page'],
    ],
  },
  {
    group: 'Communication',
    id: 'notifications',
    label: 'Notifications',
    icon: 'bell',
    intro: 'Choose when to email your clients and where replies go.',
    view: notificationsView,
    fields: [
      ['notif_new_booking', 'Booking confirmation', 'new booking client email notification'],
      ['reply_to_email', 'Reply-to email', 'reply to address inbox'],
      ['reminder_hours', 'Reminder email', 'reminders remind hours before appointment'],
    ],
  },
  {
    group: 'Communication',
    id: 'templates',
    label: 'Email templates',
    icon: 'mail',
    intro: 'Personalize the messages your clients receive.',
    view: templatesView,
    fields: Object.entries(templates).flatMap(([id, [label]]) => [
      ['email_' + id + '_subject', label + ' subject', 'email title'],
      ['email_' + id + '_message', label + ' message', 'email body content placeholder variables'],
    ]),
  },
];

const currencies = {
  USD: 'US dollar',
  EUR: 'Euro',
  GBP: 'British pound',
  AUD: 'Australian dollar',
  CAD: 'Canadian dollar',
  CHF: 'Swiss franc',
  INR: 'Indian rupee',
};
const e = escapeText;
let saved = structuredClone(owner),
  draft = structuredClone(saved);
let section,
  sub = 'weekly',
  kind = 'confirmation',
  lastEdited = null,
  redirect = !!draft.redirect_url,
  priorUrl = draft.redirect_url;
const find = $('#find'),
  directory = $('#directory'),
  editor = $('#editor');
const el = (key) => editor.elements.namedItem(key);
const differs = (k) => JSON.stringify(draft[k]) !== JSON.stringify(saved[k]);
const changed = () =>
  areas.filter(
    (a) =>
      a.fields.some(([key]) => differs(key)) ||
      (a.id === 'booking-form' && redirect !== !!saved.redirect_url),
  );
const dirty = () => changed().length > 0;
// Match specific field names before broad group names, keeping results grouped.
const normalize = (text) =>
  text
    .trim()
    .toLowerCase()
    .replace(/[-_/]+/g, ' ')
    .replace(/\s+/g, ' ');
function matches(area, query) {
  const words = query.split(' ');
  const dayIndex = weekdays.findIndex((day) =>
    words.some((word) => word.length >= 3 && day.toLowerCase().startsWith(word)),
  );
  return area.fields
    .flatMap(([key, label, terms]) => {
      const name = normalize(label),
        aliases = normalize(terms);
      const haystack = name + ' ' + aliases + ' ' + normalize(area.label + ' ' + area.group);
      if (!words.every((word) => haystack.includes(word))) return [];
      const rank =
        name === query
          ? 5
          : name.startsWith(query)
          ? 4
          : name.includes(query)
          ? 3
          : aliases.includes(query)
          ? 2
          : 1;
      if (key === 'availability' && dayIndex >= 0)
        return [{ key: 'day-' + dayIndex, label: weekdays[dayIndex] + ' hours', rank }];
      return [{ key, label, rank }];
    })
    .sort((a, b) => b.rank - a.rank);
}
const route = () => location.hash.slice(1).split('/');
function renderIndex() {
  const q = normalize(find.value),
    changes = changed();
  const results = areas
    .map((a) => ({ a, match: q ? matches(a, q) : [{ key: '', label: a.label, rank: 0 }] }))
    .filter((result) => result.match.length)
    .sort((left, right) => right.match[0].rank - left.match[0].rank);
  let html = '',
    group = '';
  for (const { a, match } of results) {
    const heading = q ? a.label : a.group;
    if (group !== heading) {
      group = heading;
      html += '<h3>' + heading + '</h3>';
    }
    for (const { key, label } of match) {
      html += `<button data-area="${a.id}" data-target="${key}" ${
        !q && a.id === section.id ? 'aria-current="page"' : ''
      }>
   ${icon(a.icon)}<span>${label}</span>${
     changes.includes(a) ? '<i aria-label="Unsaved changes" title="Unsaved changes"></i>' : ''
   }${icon('right')}</button>`;
    }
  }
  $('#sections').innerHTML =
    html ||
    '<div class="nothing"><b>No settings found</b><p>Try “hours” or “email”.</p><button data-do="clear">Clear search</button></div>';
  $('#expand span').textContent = section.label;
  directory.classList.toggle('searching', !!q);
  $('#sections').scrollTop = 0;
  const total = results.reduce((count, result) => count + result.match.length, 0);
  $('#result-count').textContent = q ? total + ' matching setting' + (total === 1 ? '' : 's') : '';
}
function saveState() {
  const changes = changed(),
    count = changes.length;
  $('#saved').innerHTML = count
    ? '<i></i>Unsaved changes' + (count > 1 ? ' in ' + count + ' sections' : '')
    : icon('tick') + 'All changes saved';
  $('#save').disabled = !count;
  const reset = $('[data-do=reset-template]');
  if (reset)
    reset.disabled = !draft['email_' + kind + '_subject'] && !draft['email_' + kind + '_message'];
  $('[data-do=discard]').hidden = !count;
  for (const btn of document.querySelectorAll('[data-area]')) {
    const needs = changes.some((a) => btn.dataset.area === a.id);
    if (!needs) btn.querySelector('i')?.remove();
    else if (!btn.querySelector('i'))
      btn.lastElementChild.insertAdjacentHTML(
        'beforebegin',
        '<i aria-label="Unsaved changes" title="Unsaved changes"></i>',
      );
  }
}
function render() {
  const [id, part] = route();
  section = areas.find((a) => a.id === id) || areas[0];
  if (id === 'availability') sub = part === 'time-off' ? 'time-off' : 'weekly';
  if (id === 'templates') {
    kind = Object.hasOwn(templates, part) ? part : 'confirmation';
    lastEdited = null;
  }
  $('#pane').innerHTML = `<div class="section-art"><h2 tabindex="-1">${section.label}</h2><p>${
    section.intro
  }</p></div><div class="contents">${section.view()}</div>`;
  $('#tools [data-do=preview] span').textContent =
    section.id === 'templates' ? 'Preview email' : 'Client preview';
  if (section.id === 'availability' && sub === 'weekly') showHoursError();
  renderIndex();
  saveState();
}
function navigate(id, target = '', part = '') {
  if (target === 'exceptions') part = 'time-off';
  if (target.startsWith('email_')) part = target.split('_')[1];
  if (target === 'cancel_cutoff_hours' && !draft.allow_customer_cancel) target = 'allow_customer_cancel';
  if (target === 'redirect_url' && !redirect) target = 'use-redirect';
  if (target === 'success_message' && redirect) target = 'use-message';
  const hash = '#' + id + (part ? '/' + part : '');
  if (location.hash !== hash) history.pushState(null, '', hash);
  find.value = '';
  directory.classList.remove('expanded');
  $('#expand').setAttribute('aria-expanded', 'false');
  render();
  const node = target ? el(target) || document.getElementById(target) : null;
  const selected = $('#sections [aria-current]');
  const results = $('#sections');
  if (selected && results.clientHeight < results.scrollHeight)
    results.scrollTop = selected.offsetTop - results.clientHeight / 2;
  (node || $('.section-art h2')).focus({ preventScroll: true });
  if (node) {
    node.scrollIntoView({ block: 'nearest' });
    node.closest('.field,.option,.slot-row,.grouping')?.classList.add('found');
  } else if (editor.getBoundingClientRect().top < 60 || innerWidth < 761)
    editor.scrollIntoView({ block: 'start' });
}
window.addEventListener('hashchange', () => {
  find.value = '';
  render();
});
find.oninput = renderIndex;
find.onkeydown = (event) => {
  if (['ArrowDown', 'Enter'].includes(event.key)) {
    event.preventDefault();
    if (event.key === 'Enter') $('#sections [data-area]')?.click();
    else $('#sections button')?.focus();
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    find.value = '';
    renderIndex();
    find.blur();
  }
};
document.addEventListener('keydown', (event) => {
  if (dialog.open) return;
  if (event.key === '/' && !event.target.closest('input,textarea,select')) {
    event.preventDefault();
    find.focus();
    find.select();
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault();
    if (dirty()) submitSettings();
  }
  const buttons = [...document.querySelectorAll('#sections button')],
    i = buttons.indexOf(event.target);
  if (i < 0) return;
  if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
    event.preventDefault();
    (buttons[i + (event.key === 'ArrowDown' ? 1 : -1)] || find).focus();
  }
  if (event.key === 'Escape') {
    find.value = '';
    renderIndex();
    find.focus();
  }
});

// Only overrides go into the draft. Show the full default text for editing.
function editableValue(key) {
  if (!key.startsWith('email_') || draft[key]) return draft[key];
  const [, type, part] = key.split('_');
  return templates[type][part === 'subject' ? 1 : 2];
}
const field = (key, label, attrs = '', hint = '') =>
  `<label class="field">${label}<input name="${key}" value="${e(editableValue(key))}" ${attrs}>${
    hint ? '<small>' + hint + '</small>' : ''
  }</label>`;
const textField = (key, label, attrs = '', hint = '') =>
  `<label class="field">${label}<textarea name="${key}" rows="3" ${attrs}>${e(
    editableValue(key),
  )}</textarea>${hint ? '<small>' + hint + '</small>' : ''}</label>`;
const choices = (map, value) =>
  Object.entries(map)
    .map(
      ([k, label]) =>
        `<option value="${e(k)}" ${String(value) === k ? 'selected' : ''}>${e(label)}</option>`,
    )
    .join('');
const selectField = (key, label, map, hint = '') =>
  `<label class="field">${label}<select name="${key}">${choices(map, draft[key])}</select>${
    hint ? '<small>' + hint + '</small>' : ''
  }</label>`;
const toggle = (key, label, hint) =>
  `<label class="option"><span><b>${label}</b><small>${hint}</small></span><input role="switch" type="checkbox" name="${key}" ${
    draft[key] ? 'checked' : ''
  }></label>`;
const groupTitle = (name, symbol) => `<h3 class="group-title">${icon(symbol)}${name}</h3>`;
const marker = (name) => '<div class="marker">' + e(init(name) || '–') + '</div>';
function profileView() {
  const zones = Intl.supportedValuesOf?.('timeZone') || [
    'America/New_York',
    'America/Los_Angeles',
    'Europe/London',
    'Asia/Dhaka',
    'Asia/Tokyo',
    'Australia/Sydney',
  ];
  const timezones = Object.fromEntries(
    [...new Set(['UTC', ...zones, draft.business_timezone])].map((z) => [
      z,
      z.replaceAll('_', ' ').replaceAll('/', ' / '),
    ]),
  );
  return `<div class="grouping">
 ${groupTitle('Public details', 'person')}
 <div class="field-pair">${field('name', 'Full name', 'required placeholder="Your name"')}${field(
   'business_name',
   'Business name',
   'placeholder="Your business or studio"',
 )}</div>
 ${textField(
   'bio',
   'Short bio',
   'placeholder="Introduce yourself to clients"',
   'Shown on your booking page.',
 )}
 </div><div class="grouping">
 ${groupTitle('Contact & time zone', 'globe')}
 <div class="field-pair">${field(
   'admin_email',
   'Contact email',
   'type="email" required',
   'Booking updates go to this address.',
 )}
 ${selectField(
   'business_timezone',
   'Time zone',
   timezones,
   'Used for your schedule and appointment times.',
 )}</div>
 </div>`;
}
function paymentsView() {
  return `<div class="grouping">${groupTitle('Payment methods', 'card')}
 <div class="option"><span><b>Card payments <em class="state ${draft.cardReady ? 'ready' : ''}">${
   draft.cardReady ? 'Set up in preview' : 'Not connected'
 }</em></b><small>Accept online payments through Stripe.</small></span>
 <button id="cardReady" type="button" data-do="stripe">${
   draft.cardReady ? 'Manage' : 'Set up Stripe'
 }${icon('right')}</button></div>
 ${toggle('accept_cash', 'Accept cash', 'Let clients book now and pay in person.')}
 <p class="notice" id="blocked" ${
   draft.cardReady || draft.accept_cash ? 'hidden' : ''
 }>Clients can’t book services that require a deposit until you enable cash or set up Stripe.</p>
 </div><div class="grouping">
 ${groupTitle('Pricing', 'cash')}
 ${selectField(
   'currency',
   'Currency',
   Object.fromEntries(Object.entries(currencies).map(([k, v]) => [k, k + ' — ' + v])),
   'This preview changes the currency label across the sample data without converting amounts.',
 )}
 <p>Set prices and deposits for each service in <a href="${
   $('[data-page="services.html"]').href
 }">Services</a>.</p></div>`;
}
const hoursLabel = (n) => n + ' hour' + (n === 1 ? '' : 's');
const selectTimes = (times, zero = 'Off') =>
  Object.fromEntries(times.map((n) => [n, n ? hoursLabel(n) + ' before' : zero]));
function rulesView() {
  return `<div class="grouping">${groupTitle('Booking window', 'clock')}
 <div class="field-pair">${selectField(
   'min_notice',
   'Minimum notice',
   Object.fromEntries([1, 2, 4, 12, 24, 48].map((n) => [n, hoursLabel(n)])),
   'How close to a session clients can book.',
 )}
 ${selectField(
   'max_advance',
   'Maximum advance booking',
   { 14: '2 weeks', 30: '30 days', 60: '60 days', 90: '90 days', 180: '180 days' },
   'How far ahead your calendar is open.',
 )}</div>
 <div class="option wrap"><span><b>Buffer after sessions</b><small>Used when a service has no buffer of its own.</small></span>
 <div class="pick-one" role="group" aria-label="Buffer after sessions">${[0, 5, 10, 15, 30]
   .map(
     (n) =>
       `<button type="button" ${n === 0 ? 'id="buffer_after"' : ''} data-buffer="${n}" aria-pressed="${
         +draft.buffer_after === n
       }">${n ? n + ' min' : 'None'}</button>`,
   )
   .join('')}</div></div>
 </div><div class="grouping">${groupTitle('Cancellations', 'calendar')}
 ${toggle(
   'allow_customer_cancel',
   'Allow clients to cancel',
   'Include a cancellation link in confirmation emails. You’ll get an email when a client cancels.',
 )}
 <div id="deadline" ${draft.allow_customer_cancel ? '' : 'hidden'}>${selectField(
   'cancel_cutoff_hours',
   'Cancellation deadline',
   selectTimes([0, 1, 2, 12, 24, 48, 72], 'Any time before the appointment'),
   'After this point, clients must contact you.',
 )}</div></div>`;
}
function notificationsView() {
  return `<div class="grouping">${groupTitle('Client emails', 'mail')}
 ${toggle(
   'notif_new_booking',
   'Booking confirmation',
   'Email the client when they book an appointment.',
 )}
 <div class="field-pair">${field(
   'reply_to_email',
   'Reply-to email',
   'type="email" placeholder="' + e(draft.admin_email) + '"',
   'Leave blank to use your contact email.',
 )}
 ${selectField(
   'reminder_hours',
   'Reminder email',
   selectTimes([0, 1, 2, 12, 24, 48]),
   'Send one reminder before the appointment.',
 )}</div>
 </div><div class="grouping related">
 ${related('templates', 'Email templates', 'Edit the subject and message for each email.')}
 ${related(
   'rules',
   'Cancellation rules',
   'Manage the cancellation link and deadline.',
   'allow_customer_cancel',
 )}
 </div>`;
}
function related(id, label, hint, target = '') {
  return `<button type="button" class="option" data-route="${id}" data-jump="${target}">${icon(
    areas.find((x) => x.id === id).icon,
  )}<span><b>${label}</b><small>${hint}</small></span>${icon('right')}</button>`;
}
function styleView() {
  const designs = [
    ['coast', 'Coast', 'Guided steps'],
    ['bloom', 'Bloom', 'Service cards'],
    ['tempo', 'Tempo', 'Time first'],
  ];
  return `<div class="style-header">${groupTitle('Form design', 'layers')}<a href="${e(
    visitorURL('frontend', draft.form_design),
  )}" target="_blank" rel="opener">Compare designs ${icon('arrow')}</a></div>
 <div class="designs" role="group" id="form_design" tabindex="-1" aria-label="Form design">
 ${designs
   .map(
     ([id, label, desc]) => `<button type="button" data-form-design="${id}" aria-pressed="${
       id === draft.form_design
     }"><span class="sample-layout" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
 <span class="style-meta"><b>${label}</b><small>${desc}</small></span>${icon('tick')}</button>`,
   )
   .join('')}</div>
 <a class="visitor-link" href="${e(
   visitorURL('booking', draft.form_design),
 )}" target="_blank" rel="opener">${icon('eye')}Try this design in a new tab ${icon('arrow')}</a>`;
}
function formView() {
  return `<div class="grouping">
 <button type="button" class="option" data-admin="page">${icon(
   'page',
 )}<span><b>Booking page</b><small>Manage the page, copy the link or get the shortcode.</small></span>${icon(
   'right',
 )}</button>
 </div><div class="grouping">${styleView()}</div><div class="grouping">
 ${groupTitle('After booking', 'form')}
 <div class="pick-one" role="group" aria-label="After booking">
 <button type="button" data-mode="message" id="use-message" aria-pressed="${!redirect}">Show a message</button>
 <button type="button" data-mode="redirect" id="use-redirect" aria-pressed="${redirect}">Redirect to a page</button></div>
 ${
   redirect
     ? field(
         'redirect_url',
         'Redirect URL',
         'required type="url" placeholder="https://' + e(location.hostname) + '/thank-you/"',
         'Use a full link to a page on this site. Clients will go there instead of seeing the success message.',
       )
     : textField(
         'success_message',
         'Success message',
         'placeholder="Thank you! Your booking is confirmed."',
         'Clients see this message on the booking form.',
       )
 }
 </div><div class="grouping">
 ${groupTitle('Live preview', 'eye')}<div id="outcome">${outcome()}</div></div>`;
}
function outcome() {
  return `<div class="outcome">${icon(redirect ? 'link' : 'tick')}<span><b>${
    redirect ? 'Redirect after booking' : 'Booking complete'
  }</b><small>${e(
    redirect
      ? draft.redirect_url || 'Enter a destination above'
      : draft.success_message.trim() || defaultPrefs.success_message,
  )}</small></span></div>`;
}
function templatesView() {
  const [, subject, body] = templates[kind],
    prefix = 'email_' + kind + '_';
  return `<div class="grouping template">
 <div class="line"><label class="field">Email type<select id="kind">${choices(
   Object.fromEntries(Object.entries(templates).map(([key, [name]]) => [key, name])),
   kind,
 )}</select></label>
 <button type="button" class="plain" data-do="reset-template">${icon(
   'replay',
 )}Reset to default</button></div>
 ${field(prefix + 'subject', 'Subject', 'maxlength="200" placeholder="' + e(subject) + '"')}
 ${textField(
   prefix + 'message',
   'Message',
   'maxlength="2000" placeholder="' + e(body) + '"',
   'This appears above the appointment details. Select a field to insert a variable.',
 )}
 <div class="tokens"><span>Insert</span>${['customer_name', 'service', 'business_name', 'date_time']
   .map(
     (t) =>
       `<button type="button" data-token="${t}" title="Insert {${t}}">${t
         .replace('_', ' ')
         .replace('date time', 'date & time')
         .replace(/^./, (char) => char.toUpperCase())}</button>`,
   )
   .join('')}</div>
 </div>`;
}

// Weekly hours and single-date exceptions share the same local minute scale.
function timeSelect(value, end, label, attrs) {
  const values = Array.from({ length: 96 }, (_, i) => (i + (end ? 1 : 0)) * 15);
  if (!values.includes(value)) values.push(value);
  return `<select aria-label="${label}" ${attrs}>${values
    .sort((a, b) => a - b)
    .map(
      (m) =>
        `<option value="${m}" ${value === m ? 'selected' : ''}>${
          m === 1440 ? 'Midnight' : when(m)
        }</option>`,
    )
    .join('')}</select>`;
}
function slotRow(ranges, i) {
  const dayName = weekdays[i];
  const action = (op, label, symbol, extra = '') =>
    `<button type="button" class="icon" data-${op}="${i}" ${extra} aria-label="${label}" title="${label}">${icon(
      symbol,
    )}</button>`;
  return `<div class="slot-row">
 <label><input type="checkbox" role="switch" data-weekday="${i}" id="day-${i}" ${
   ranges.length ? 'checked' : ''
 }>${dayName}</label>
 <div class="spans">${
   ranges
     .map(
       ([a, b], j) => `<div class="hours-range">
 ${timeSelect(
   a,
   false,
   dayName + ' start ' + (j + 1),
   'data-slot="' + i + '-' + j + '-0"',
 )}<span>–</span>${timeSelect(b, true, dayName + ' end ' + (j + 1), 'data-slot="' + i + '-' + j + '-1"')}
 ${
   ranges.length > 1
     ? action('remove', 'Remove ' + dayName + ' hours ' + (j + 1), 'x', 'data-at="' + j + '"')
     : ''
 }</div>`,
     )
     .join('') || '<small>Unavailable</small>'
 }</div>
 ${
   ranges.length
     ? '<div class="actions">' +
       action('add', 'Add hours on ' + dayName, 'plus') +
       action('copy', 'Copy ' + dayName + ' hours', 'copy') +
       '</div>'
     : ''
 }
 </div>`;
}
function exceptionRow(x, i) {
  const n = dateIndex(x.date);
  return `<div class="option">
 <span class="date-tile">${dayText(n, { month: 'short' })}<b>${day(n).getDate()}</b></span>
 <span><b>${e(x.title || (x.type === 'open' ? 'Custom hours' : 'Time off'))}</b>
 <small>${dayText(n, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })} · ${
   x.type === 'open' ? 'Open' : 'Closed'
 } ${x.start === 0 && x.end === 1440 ? 'all day' : hoursText([[x.start, x.end]])}</small></span>
 <button type="button" class="icon" data-delete="${i}" aria-label="Remove ${e(
   x.title || x.date,
 )}" title="Remove date">${icon('trash')}</button></div>`;
}
function availabilityView() {
  return `<div class="grouping workweek">
 <div class="filters" role="group" aria-label="Availability">
 <button type="button" id="availability" data-tab="weekly" aria-pressed="${
   sub === 'weekly'
 }">Weekly hours</button>
 <button type="button" data-tab="time-off" aria-pressed="${
   sub === 'time-off'
 }">Time off & custom hours</button></div>
 ${
   sub === 'weekly'
     ? `<div class="line zone"><button type="button" class="plain" data-route="profile" data-jump="business_timezone">${icon(
         'globe',
       )}${e(draft.business_timezone.replaceAll('_', ' '))}${icon(
         'edit',
       )}</button><span>${availabilityTotal()}</span></div>
 ${
   draft.availability.every((day) => !day.length)
     ? '<div class="hours-preset"><span>Choose a day below or start with a weekday schedule.</span><button type="button" data-do="weekdays">Mon–Fri, 9 AM – 5 PM</button></div>'
     : ''
 }
 <div class="days">${draft.availability.map(slotRow).join('')}</div>`
     : `<div class="line wrap"><p>Time off blocks hours. Custom hours replace your usual schedule for that date.</p>
 <button type="button" id="exceptions" data-do="exception">${icon('plus')}Add date</button></div>
 <div class="dates">${
   draft.exceptions.map(exceptionRow).join('') ||
   '<div class="nothing">' +
     icon('calendar') +
     '<b>Your regular hours apply every week</b><p>Add a date for a holiday, a break or extra hours.</p></div>'
 }</div>`
 }
 </div>`;
}
const availabilityTotal = () => {
  if (scheduleError()) return 'Check hours';
  const mins = draft.availability.flat().reduce((total, [a, b]) => total + Math.max(0, b - a), 0);
  return duration(mins) + ' per week';
};
function scheduleError() {
  for (const [i, ranges] of draft.availability.entries()) {
    const sorted = ranges
      .map(([start, end], index) => ({ start, end, index }))
      .sort((a, b) => a.start - b.start);
    for (const [j, range] of sorted.entries()) {
      const target = i + '-' + range.index + '-';
      if (range.start >= range.end)
        return {
          slot: target + '1',
          reason: 'Choose an end time after the start time on ' + weekdays[i] + '.',
        };
      if (j && range.start < sorted[j - 1].end)
        return {
          slot: target + '0',
          reason: 'The hours on ' + weekdays[i] + ' overlap. Choose a later start or an earlier end.',
        };
    }
  }
}
function showHoursError() {
  const prior = $('.days [aria-invalid]');
  if (prior) clearError(prior);
  const error = scheduleError();
  if (!error) return;
  const control = $('[data-slot="' + error.slot + '"]');
  showError(control, control.closest('.slot-row'), error.reason);
}
function checkHours() {
  const error = scheduleError();
  if (!error) return true;
  if (!$('.days')) navigate('availability');
  const control = $('[data-slot="' + error.slot + '"]');
  control.focus({ preventScroll: true });
  control.closest('.slot-row').scrollIntoView({ block: 'center' });
  return false;
}
function copyDay(i) {
  if (!checkHours()) return;
  modal(
    'Copy ' + weekdays[i] + ' hours',
    `<form id="copy-days">
 <p>${hoursText(draft.availability[i])}</p>
 <small>Replace the hours on the days you select.</small>
 <div class="check-days">${weekdays
   .map((d, j) =>
     j === i
       ? ''
       : `<label><input type="checkbox" name="days" value="${j}" ${j < 5 ? 'checked' : ''}>${d}</label>`,
   )
   .join('')}</div>
 <div class="line form-actions"><button type="button" data-do="close">Cancel</button><button class="primary">Copy hours</button></div></form>`,
  );
  const form = $('#copy-days');
  form.onchange = () => ($('#copy-days .primary').disabled = !form.querySelector(':checked'));
  form.onsubmit = (event) => {
    event.preventDefault();
    for (const dest of new FormData(form).getAll('days'))
      draft.availability[dest] = structuredClone(draft.availability[i]);
    dialog.close();
    render();
    message('Hours copied to your draft');
  };
}
function addException() {
  modal(
    'Add date',
    `<form id="add-date">
 <div class="field-pair"><label class="field">Date<input type="date" name="date" required min="${isoDay(
   todayIndex,
 )}" value="${isoDay(todayIndex)}"></label>
 <label class="field">Schedule<select name="type"><option value="block">Time off</option><option value="open">Custom hours</option></select></label></div>
 <label class="availability">All day<input type="checkbox" name="allDay" role="switch" checked></label>
 <div class="field-pair" id="times" hidden><label class="field">Start${timeSelect(
   540,
   false,
   'Start',
   'name="start"',
 )}</label><label class="field">End${timeSelect(1020, true, 'End', 'name="end"')}</label></div>
 <label class="field">Label <span>Optional</span><input name="title" placeholder="e.g. Winter break"></label>
 <small>Existing appointments will stay on your calendar.</small>
 <div class="line form-actions"><button type="button" data-do="close">Cancel</button><button class="primary">Add date</button></div></form>`,
  );
  const form = $('#add-date'),
    f = form.elements;
  const allDay = () => f.type.value === 'block' && f.allDay.checked;
  form.oninput = () => {
    f.allDay.parentElement.hidden = f.type.value === 'open';
    $('#times').hidden = allDay();
    f.end.setCustomValidity(
      !allDay() && +f.end.value <= +f.start.value ? 'End time must be later than start.' : '',
    );
    f.date.setCustomValidity('');
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    const x = {
      date: f.date.value,
      type: f.type.value,
      title: f.namedItem('title').value.trim(),
      start: allDay() ? 0 : +f.start.value,
      end: allDay() ? 1440 : +f.end.value,
    };
    if (
      draft.exceptions.some(
        (item) =>
          item.date === x.date && item.start < x.end && item.end > x.start && item.type === x.type,
      )
    ) {
      f.date.setCustomValidity(
        'This overlaps another entry of the same type. Choose a different date or time.',
      );
      f.date.reportValidity();
      return;
    }
    draft.exceptions.push(x);
    draft.exceptions.sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
    dialog.close();
    render();
  };
}
function stripeSetup() {
  // Only demonstration tokens may be submitted. Never put credentials in draft or storage.
  const keys = [
    ['Publishable key', 'pk_test_demo'],
    ['Secret key', 'sk_test_demo'],
    ['Webhook signing secret', 'whsec_demo'],
  ];
  modal(
    'Set up Stripe',
    `<form id="stripe-form" autocomplete="off">
 <p class="notice">Preview only. Use the sample keys below. Never enter real credentials.</p>
 ${keys
   .map(
     ([label, value], i) =>
       `<label class="field">${label}<input type="${
         i ? 'password' : 'text'
       }" name="demo${i}" placeholder="${
         draft.cardReady ? 'Saved in preview' : value
       }" pattern="${value}" title="Use the sample keys for this preview" autocomplete="off" ${
         draft.cardReady ? '' : 'required'
       }></label>`,
   )
   .join('')}
 <button type="button" class="plain" id="fill-sample">Use sample keys</button>
 <small>In the plugin, use the signing secret for your Stripe webhook that handles payment_intent.succeeded.</small>
 <div class="line form-actions">${
   draft.cardReady
     ? '<button type="button" id="clear-card">Reset preview</button>'
     : '<button type="button" data-do="close">Cancel</button>'
 }<button class="primary">Apply to preview</button></div>
 </form>`,
  );
  const form = $('#stripe-form');
  $('#fill-sample').onclick = () =>
    keys.forEach(([, value], i) => (form.elements['demo' + i].value = value));
  const apply = (ready) => {
    draft.cardReady = ready;
    form.reset();
    dialog.close();
    render();
  };
  if (draft.cardReady) $('#clear-card').onclick = () => apply(false);
  form.onsubmit = (event) => {
    event.preventDefault();
    apply(true);
  };
}
function preview() {
  if (section.id === 'availability' && !checkHours()) return;
  const booking = visits.find((b) => b.id === 1) || visits.find(holdsTime);
  const who = booking?.name || 'Jordan Ellis',
    service = booking ? titleOf(booking) : 'Strategy session';
  const time = booking ? format(booking.day) + ' · ' + when(booking.start) : 'Wed, Dec 16 · 9:30 AM';
  const business = draft.business_name.trim() || draft.name;
  const sample = `<div class="ticket-view">${icon('calendar')}<span><b>${e(
    service,
  )}</b><small>${time}</small></span></div>`;
  if (section.id === 'templates') {
    const values = { customer_name: who, service, business_name: business, date_time: time };
    const fill = (field, index) =>
      e(
        (draft['email_' + kind + '_' + field].trim() || templates[kind][index]).replace(
          /\{(customer_name|service|business_name|date_time)\}/g,
          (_, k) => values[k],
        ),
      );
    modal(
      'Email preview',
      `<div class="client-view"><small>To ${e(who)} · Reply to ${e(
        draft.reply_to_email || draft.admin_email,
      )}</small><h3>${fill('subject', 1)}</h3><p>${fill(
        'message',
        2,
      )}</p>${sample}<small>Sample email only. Nothing will be sent.</small></div>`,
    );
    return;
  }
  const days = Array.from({ length: 7 }, (_, i) => todayIndex + i);
  // An override outside the next week should be visible in its own preview.
  if (section.id === 'availability' && sub === 'time-off') {
    const dates = [...new Set(draft.exceptions.map((item) => dateIndex(item.date)))];
    if (dates.length) days.splice(0, days.length, ...dates);
  }
  const paymentMethods = [draft.cardReady ? 'Card' : '', draft.accept_cash ? 'Cash' : ''].filter(
    Boolean,
  );
  const list = services
    .filter((s) => s.active)
    .map(
      (s) =>
        `<div class="line"><span>${e(s.name)}<small>${duration(s.duration)}</small></span><b>${
          s.price ? moneyIn(s.price, draft.currency) : 'Free'
        }</b></div>`,
    )
    .join('');
  const body = {
    profile: `<p>${e(draft.bio)}</p><h4>Services</h4>${
      list || '<small>No public services yet.</small>'
    }`,
    availability: `<h4>Business hours · ${e(draft.business_timezone.replaceAll('_', ' '))}</h4>${days
      .map(
        (n) =>
          `<div class="line"><b>${format(n)}</b><span>${hoursText(windowsOn(n, draft))}</span></div>`,
      )
      .join('')}`,
    rules: `<p>Book at least ${hoursLabel(+draft.min_notice)} ahead and up to ${
      draft.max_advance
    } days in advance.</p><p>${
      draft.allow_customer_cancel
        ? +draft.cancel_cutoff_hours
          ? 'Cancel at least ' + hoursLabel(+draft.cancel_cutoff_hours) + ' before your appointment.'
          : 'Cancel any time before your appointment.'
        : 'Contact us to cancel your appointment.'
    }</p>`,
    payments: `<h4>Payment options</h4>${
      paymentMethods
        .map((m) => '<div class="ticket-view">' + icon(m === 'Card' ? 'card' : 'cash') + m + '</div>')
        .join('') || '<p>Paid services are unavailable.</p>'
    }${list}`,
    notifications: `${sample}<p>${
      draft.notif_new_booking
        ? 'You’ll receive a confirmation email.'
        : 'No confirmation email is scheduled.'
    } ${
      +draft.reminder_hours
        ? 'A reminder will arrive ' + hoursLabel(+draft.reminder_hours) + ' before your appointment.'
        : ''
    }</p>`,
    'booking-form': outcome(),
  };
  modal(
    'Client preview',
    `<div class="client-view"><div class="profile-top">${marker(draft.name)}<div><h3>${e(
      business,
    )}</h3><small>${e(draft.name)}</small></div></div>${body[section.id]}<small>${e(
      draft.reply_to_email || draft.admin_email,
    )}</small></div>`,
  );
}

function clearError(control) {
  document.getElementById(control.getAttribute('aria-describedby'))?.remove();
  control.removeAttribute('aria-invalid');
  control.removeAttribute('aria-describedby');
}
function showError(control, container, reason) {
  const note = document.createElement('small');
  note.id = 'issue-' + (control.name || control.dataset.slot);
  note.textContent = reason;
  note.className = 'invalid';
  note.setAttribute('role', 'alert');
  control.setAttribute('aria-invalid', 'true');
  control.setAttribute('aria-describedby', note.id);
  container.append(note);
}
function validation(id, key, reason) {
  navigate(id, key);
  const control = el(key);
  showError(control, control.closest('.field'), reason);
  control.closest('.field').scrollIntoView({ block: 'center' });
}
function submitSettings() {
  if (!dirty()) return;
  for (const key of ['name', 'admin_email', 'reply_to_email']) {
    const val = draft[key].trim(),
      id = key === 'reply_to_email' ? 'notifications' : 'profile';
    if (!val && key !== 'reply_to_email') return validation(id, key, 'Please complete this field.');
    if (key !== 'name' && val) {
      const check = document.createElement('input');
      check.type = 'email';
      check.value = val;
      if (!check.validity.valid) return validation(id, key, 'Enter a valid email address.');
    }
  }
  if (!checkHours()) return;
  if (redirect) {
    let url;
    try {
      url = new URL(draft.redirect_url);
    } catch {}
    if (
      !url ||
      !['http:', 'https:'].includes(url.protocol) ||
      url.hostname !== location.hostname ||
      url.username ||
      url.password
    )
      return validation(
        'booking-form',
        'redirect_url',
        'Enter a full link on ' + location.hostname + ', including https://',
      );
  }
  for (const key of ['name', 'admin_email', 'reply_to_email', 'business_name', 'redirect_url'])
    draft[key] = draft[key].trim();
  for (const ranges of draft.availability) ranges.sort(([a], [b]) => a - b);
  if (window.coastSaveBlocked?.(submitSettings)) return;
  try {
    sessionStorage.setItem(optionStore, JSON.stringify(draft));
  } catch {
    window.coastSaveProblem(submitSettings);
    return;
  }
  previousHours.clear();
  priorUrl = draft.redirect_url;
  saved = structuredClone(draft);
  Object.assign(owner, structuredClone(saved));
  render();
  message('Settings saved in this tab');
  document.dispatchEvent(new Event('coast:saved'));
}
function discard() {
  modal(
    'Discard changes?',
    `<p class="warning">Restore the saved settings for ${changed()
      .map((a) => a.label.toLowerCase())
      .join(
        ', ',
      )}?</p><div class="line form-actions"><button data-do="close">Keep editing</button><button id="restore" class="danger">Discard changes</button></div>`,
  );
  $('#restore').onclick = () => {
    $('#save-problem')?.remove();
    previousHours.clear();
    draft = structuredClone(saved);
    redirect = !!draft.redirect_url;
    priorUrl = draft.redirect_url;
    dialog.close();
    render();
    message('Saved settings restored');
  };
}
editor.onsubmit = (event) => {
  event.preventDefault();
  submitSettings();
};
editor.addEventListener('focusin', (event) => {
  const name = event.target.name;
  if (name?.startsWith('email_')) lastEdited = name.split('_')[2];
});
const previousHours = new Map();
editor.oninput = (event) => {
  const input = event.target,
    key = input.name,
    data = input.dataset;
  if (data.weekday !== undefined) {
    const i = +data.weekday;
    if (!input.checked) previousHours.set(i, draft.availability[i]);
    draft.availability[i] = input.checked ? previousHours.get(i) || [[540, 1020]] : [];
    render();
    $('[data-weekday="' + i + '"]').focus({ preventScroll: true });
    return;
  }
  if (data.slot) {
    const [i, j, k] = data.slot.split('-');
    draft.availability[i][j][k] = +input.value;
    $('.zone span').textContent = availabilityTotal();
    showHoursError();
  }
  if (key.startsWith('email_')) {
    const [, type, part] = key.split('_');
    const original = templates[type][part === 'subject' ? 1 : 2];
    draft[key] = input.value === original || !input.value.trim() ? '' : input.value;
  } else if (Object.hasOwn(draft, key))
    draft[key] = input.type === 'checkbox' ? input.checked : input.value;
  if (input.hasAttribute('aria-invalid') && !data.slot) clearError(input);
  if (key === 'allow_customer_cancel') $('#deadline').hidden = !draft.allow_customer_cancel;
  if (key === 'accept_cash') $('#blocked').hidden = draft.cardReady || draft.accept_cash;
  if ($('#outcome')) $('#outcome').innerHTML = outcome();
  saveState();
};
editor.onchange = (event) => {
  if (event.target.id === 'kind') {
    navigate('templates', '', event.target.value);
    $('#kind').focus({ preventScroll: true });
  }
};
$('#coast').addEventListener('click', (event) => {
  const btn = event.target.closest('button');
  if (!btn) return;
  const d = btn.dataset;
  if (d.area) return navigate(d.area, d.target);
  if (d.route) return navigate(d.route, d.jump);
  if (d.tab) return navigate('availability', '', d.tab);
  if (d.formDesign) {
    draft.form_design = d.formDesign;
    render();
    $('[data-form-design="' + d.formDesign + '"]').focus({ preventScroll: true });
    return;
  }
  if (d.mode) {
    if (redirect) priorUrl = draft.redirect_url;
    redirect = d.mode === 'redirect';
    draft.redirect_url = redirect ? priorUrl : '';
    render();
    $('#use-' + d.mode).focus({ preventScroll: true });
    return;
  }
  if (d.buffer !== undefined) {
    draft.buffer_after = d.buffer;
    for (const b of document.querySelectorAll('[data-buffer]'))
      b.setAttribute('aria-pressed', String(b === btn));
    saveState();
    return;
  }
  if (d.token) {
    const field = el('email_' + kind + '_' + (lastEdited || 'message'));
    if (!lastEdited) field.setSelectionRange(field.value.length, field.value.length);
    const preceding = field.value.slice(0, field.selectionStart);
    const token = (/\S$/.test(preceding) ? ' ' : '') + '{' + d.token + '}';
    if (
      field.value.length - (field.selectionEnd - field.selectionStart) + token.length >
      field.maxLength
    ) {
      message('This field is full');
      return;
    }
    field.setRangeText(token, field.selectionStart, field.selectionEnd, 'end');
    field.focus();
    field.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  if (d.copy !== undefined) return copyDay(+d.copy);
  if (d.add !== undefined) {
    const ranges = draft.availability[d.add];
    if (!checkHours()) return;
    ranges.sort(([a], [b]) => a - b);
    const gaps = [
      [0, ...ranges.map((r) => r[1])],
      [...ranges.map((r) => r[0]), 1440],
    ];
    let start = Math.max(...ranges.map((r) => r[1])) + 60;
    if (start >= 1440) {
      const j = gaps[0].findIndex((a, k) => gaps[1][k] > a);
      if (j < 0) {
        message('Make room for another time range first');
        return;
      }
      start = gaps[0][j];
      ranges.push([start, Math.min(start + 60, gaps[1][j])]);
    } else ranges.push([start, Math.min(start + 60, 1440)]);
    render();
    $('[data-slot="' + d.add + '-' + (ranges.length - 1) + '-0"]').focus();
    return;
  }
  if (d.remove !== undefined) {
    draft.availability[d.remove].splice(+d.at, 1);
    render();
    return;
  }
  if (d.delete !== undefined) {
    draft.exceptions.splice(+d.delete, 1);
    render();
    return;
  }
  if (btn.id === 'expand') {
    const expanded = directory.classList.toggle('expanded');
    btn.setAttribute('aria-expanded', String(expanded));
    return;
  }
  switch (d.do) {
    case 'settings':
      toggleSettings($('#settings').hidden);
      break;
    case 'preview':
      preview();
      break;
    case 'close':
      dialog.close();
      break;
    case 'clear':
      find.value = '';
      renderIndex();
      find.focus();
      break;
    case 'discard':
      discard();
      break;
    case 'weekdays':
      draft.availability = weekdays.map((day, i) => (i < 5 ? [[540, 1020]] : []));
      render();
      $('#day-0').focus({ preventScroll: true });
      break;
    case 'exception':
      addException();
      break;
    case 'stripe':
      stripeSetup();
      break;
    case 'reset-template':
      draft['email_' + kind + '_subject'] = '';
      draft['email_' + kind + '_message'] = '';
      render();
      message('Default wording restored in your draft');
      break;
  }
});
window.addEventListener('beforeunload', (event) => {
  if (dirty()) {
    event.preventDefault();
    event.returnValue = true;
  }
});
render();
