let filter = 'all',
  chosen = services[0]?.id;
function serviceRow(s) {
  const label = escapeText(s.name);
  const meta = [
    defaultBuffer(s) ? defaultBuffer(s) + ' min buffer' : 'No buffer',
    deposit(s) ? depositLabel(s) + ' deposit' : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return `<div class="service-grid service-row" data-id="${s.id}" data-chosen="${
    chosen === s.id
  }" data-active="${s.active}">
  <button class="pick" data-do="pick" aria-pressed="${chosen === s.id}" aria-controls="service-info">
    <span class="service-name">${letterTile(s)}<span><b>${label}</b><small>${meta}</small></span></span>
    <span class="length">${s.duration} min</span>
    <span class="cost">${priceLabel(s.price)}</span>
  </button>
  <button role="switch" aria-checked="${
    s.active
  }" data-do="toggle" aria-label="Active, ${label}" title="${
    s.active ? 'Hide from booking page' : 'Show on booking page'
  }"></button>
  <button class="icon more" data-do="options" aria-controls="more-actions" aria-expanded="false" aria-label="More actions for ${label}">${icon(
    'more',
  )}</button>
 </div>`;
}
function updateDetails(s) {
  $('.details').hidden = !s;
  if (!s) return;
  const due = deposit(s);
  $('#visibility').className = 'badge ' + (s.active ? 'green' : 'inactive');
  $('#visibility').textContent = s.active ? 'Active' : 'Hidden';
  const info = $('#service-info');
  info.innerHTML = `<h2>${escapeText(s.name)}</h2>
 ${s.description ? '<p>' + escapeText(s.description) + '</p>' : ''}
 <div class="schedule">
  <div class="line"><b>Time on calendar</b><strong>${duration(
    s.duration + defaultBuffer(s),
  )}</strong></div>
  <div class="meter" aria-hidden="true"><i style="flex:${s.duration}"></i>${
    defaultBuffer(s) ? '<i style="flex:' + defaultBuffer(s) + '"></i>' : ''
  }</div>
  <div class="legend"><span>${s.duration} min session</span><span>${
    defaultBuffer(s) ? defaultBuffer(s) + ' min buffer' : 'No buffer'
  }</span></div>
 </div>
 <dl class="payment"><dt>Service price</dt><dd>${priceLabel(s.price)}</dd>
 ${
   s.price
     ? `<dt>Deposit${due && s.deposit_type === 'percent' ? ' (' + depositLabel(s) + ')' : ''}</dt><dd>${
         due ? dollars(due) : 'None'
       }</dd>`
     : ''
 }
 ${due ? `<dt>Remaining balance</dt><dd>${dollars(s.price - due)}</dd>` : ''}</dl>`;
  if (!s.active)
    info.insertAdjacentHTML(
      'beforeend',
      '<p class="visibility-note">Clients can’t book this service while it’s hidden.</p>',
    );
}
function renderList() {
  closeMenu();
  const q = $('#query').value.trim().toLowerCase();
  const shown = services.filter(
    (s) => (filter === 'all' || s.active === (filter === 'active')) && s.name.toLowerCase().includes(q),
  );
  if (!shown.some((s) => s.id === chosen)) chosen = shown[0]?.id;
  const active = services.filter((s) => s.active).length;
  $('#summary').textContent = active + ' active · ' + (services.length - active) + ' hidden';
  for (const btn of document.querySelectorAll('[data-filter]'))
    btn.setAttribute('aria-pressed', String(btn.dataset.filter === filter));
  $('#services').innerHTML = shown.map(serviceRow).join('');
  $('.labels').hidden = !shown.length;
  $('#empty-list').hidden = !!shown.length;
  if (!shown.length) {
    $('#empty-list h2').textContent = services.length ? 'No matching services' : 'No services yet';
    $('#empty-list p').textContent = services.length
      ? 'Try a different name or clear the filters.'
      : 'Add your first service so clients can book a time with you.';
    $('#empty-list button').dataset.do = services.length ? 'reset' : 'create';
    $('#empty-list button').textContent = services.length ? 'Clear filters' : 'New service';
  }
  updateDetails(serviceById(chosen));
}
function resetFilters() {
  filter = 'all';
  $('#query').value = '';
}
function saveChanges(text) {
  let saved = true;
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(services));
  } catch {
    saved = false;
  }
  renderList();
  document.dispatchEvent(new Event('coast:records'));
  message(text + (saved ? '' : ' · Only on this page'));
}
function selectService(s) {
  if (chosen !== s.id) {
    chosen = s.id;
    for (const row of document.querySelectorAll('.service-row')) {
      row.dataset.chosen = String(+row.dataset.id === chosen);
      row.querySelector('.pick').setAttribute('aria-pressed', row.dataset.chosen);
    }
    updateDetails(s);
  }
  if (matchMedia('(max-width:1000px)').matches) $('.details').scrollIntoView({ block: 'nearest' });
}
const menu = $('#more-actions');
let opener;
function closeMenu(restore = false) {
  menu.hidden = true;
  opener?.setAttribute('aria-expanded', 'false');
  if (restore) opener?.focus({ preventScroll: true });
  opener = null;
}
function showMenu(btn, s) {
  const alreadyOpen = opener === btn;
  closeMenu();
  if (alreadyOpen) return;
  opener = btn;
  opener.setAttribute('aria-expanded', 'true');
  const action = (key, symbol, text) =>
    '<button data-do="' + key + '">' + icon(symbol) + text + '</button>';
  menu.dataset.id = s.id;
  menu.innerHTML =
    action('edit', 'edit', 'Edit service') +
    action('duplicate', 'copy', 'Duplicate') +
    (hasBookings(s)
      ? s.active
        ? action('toggle', 'eye', 'Hide service')
        : ''
      : action('delete', 'trash', 'Delete service'));
  menu.hidden = false;
  const r = btn.getBoundingClientRect();
  menu.style.left = r.right - menu.offsetWidth + 'px';
  menu.style.top =
    (r.bottom + menu.offsetHeight + 12 > innerHeight ? r.top - menu.offsetHeight - 5 : r.bottom + 5) +
    'px';
  menu.firstElementChild.focus({ preventScroll: true });
}
for (const event of ['pointerdown', 'focusin'])
  document.addEventListener(event, (e) => {
    if (!e.target.closest('.more,#more-actions')) closeMenu();
  });
window.addEventListener('scroll', () => closeMenu(), true);
window.addEventListener('resize', () => closeMenu());
document.addEventListener('keydown', (e) => {
  if (menu.hidden) return;
  if (e.key === 'Escape') closeMenu(true);
  if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault();
    const step = e.key === 'ArrowUp' ? -1 : 1;
    const items = [...menu.children];
    items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
  }
});
function editService(record, copy = false) {
  const editing = record && !copy;
  const initial = record || {
    name: '',
    description: '',
    price: 0,
    duration: 60,
    buffer_time: 0,
    active: true,
  };
  modal(editing ? 'Edit service' : copy ? 'Duplicate service' : 'New service', $('#editor').innerHTML);
  const form = $('#service-form');
  const f = form.elements;
  $('#price-currency').textContent = owner.currency;
  const setOptions = (input, values) =>
    values.forEach((n) => input.add(new Option(n ? n + ' min' : 'None', n)));
  setOptions(f.duration, [15, 30, 45, 60, 90, 120, 180, 240, 480]);
  setOptions(f.buffer_time, [0, 5, 10, 15, 30, 60]);
  f.namedItem('name').value = initial.name + (copy ? ' (copy)' : '');
  f.description.value = initial.description || '';
  f.duration.value = initial.duration;
  f.price.value = initial.price ? (initial.price / 100).toFixed(2) : '';
  f.buffer_time.value = initial.buffer_time;
  f.deposit_type.value = initial.deposit_type || '';
  f.deposit_amount.value =
    initial.deposit_type === 'fixed'
      ? (initial.deposit_amount / 100).toFixed(2)
      : initial.deposit_amount || '';
  f.active.checked = copy ? false : initial.active;
  $('#service-form [type=submit]').textContent = editing ? 'Save changes' : 'Create service';
  const cents = (input) => Math.round(Number(input.value) * 100);
  function draft() {
    const type = cents(f.price) > 0 ? f.deposit_type.value : '';
    return {
      name: f.namedItem('name').value.trim(),
      description: f.description.value.trim(),
      duration: +f.duration.value,
      price: cents(f.price),
      buffer_time: +f.buffer_time.value,
      active: f.active.checked,
      deposit_type: type,
      deposit_amount:
        type === 'percent' ? +f.deposit_amount.value : type === 'fixed' ? cents(f.deposit_amount) : 0,
    };
  }
  function estimate(e) {
    if (e?.target === f.deposit_type) f.deposit_amount.value = '';
    const s = draft();
    const percent = s.deposit_type === 'percent';
    f.namedItem('name').setCustomValidity(s.name ? '' : 'Enter a service name.');
    f.deposit_type.disabled = s.price <= 0;
    f.deposit_amount.disabled = !s.deposit_type;
    $('#amount-field').hidden = !s.deposit_type;
    if (f.deposit_type.disabled) f.deposit_type.value = '';
    $('#amount-field b').textContent = percent ? 'Deposit (%)' : 'Deposit (' + owner.currency + ')';
    f.deposit_amount.min = f.deposit_amount.step = percent ? 1 : 0.01;
    f.deposit_amount.max = percent ? 100 : s.price / 100;
    f.deposit_amount.setCustomValidity(
      s.deposit_type === 'fixed' && s.deposit_amount > s.price
        ? 'Deposit cannot exceed the service price.'
        : '',
    );
    const due = deposit(s);
    $('.estimate').innerHTML =
      icon('clock') +
      duration(s.duration + defaultBuffer(s)) +
      ' on your calendar' +
      (due > 0 && due <= s.price ? ' · ' + dollars(due) + ' deposit' : '');
  }
  form.addEventListener('input', estimate);
  estimate();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = editing
      ? record.id
      : Math.max(0, ...services.map((s) => s.id), ...Object.keys(palette).map(Number)) + 1;
    const next = { ...draft(), id, bookings_count: editing ? record.bookings_count : 0 };
    if (editing) services = services.map((s) => (s.id === id ? next : s));
    else services.unshift(next);
    chosen = id;
    if (
      (filter !== 'all' && next.active !== (filter === 'active')) ||
      !next.name.toLowerCase().includes($('#query').value.trim().toLowerCase())
    )
      resetFilters();
    dialog.close();
    saveChanges(editing ? 'Changes saved' : 'Service created');
    $('.service-row[data-chosen=true] .pick').focus();
  });
  if (copy) f.namedItem('name').select();
}
function clientPreview() {
  const active = services.filter((s) => s.active);
  modal(
    'Client preview',
    `<div class="public-intro"><h3>Choose a service</h3><p>with ${escapeText(firstName())}</p></div>
 ${
   active
     .map(
       (s) => `<details class="public-item" name="service">
 <summary><b>${escapeText(s.name)}</b><span>${s.duration} min</span><strong>${priceLabel(
   s.price,
 )}</strong>${icon('down')}</summary>
 ${s.description ? '<p>' + escapeText(s.description) + '</p>' : ''}
 ${deposit(s) ? '<small>' + dollars(deposit(s)) + ' deposit at booking</small>' : ''}</details>`,
     )
     .join('') || '<p>No services are available to book.</p>'
 }
 <small class="sample-note">Preview only. Bookings are disabled.</small>`,
  );
}
$('#query').addEventListener('input', renderList);
window.addEventListener('pageshow', (e) => {
  if (e.persisted) {
    services = readServices();
    renderList();
  }
});
$('#coast').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  if (btn.dataset.filter) {
    filter = btn.dataset.filter;
    renderList();
    return;
  }
  const s = serviceById(Number(btn.closest('[data-id]')?.dataset.id ?? chosen));
  const action = btn.dataset.do;
  if (menu.contains(btn)) closeMenu(true);
  switch (action) {
    case 'settings':
      toggleSettings($('#settings').hidden);
      break;
    case 'reset':
      resetFilters();
      renderList();
      break;
    case 'pick':
      selectService(s);
      break;
    case 'options':
      showMenu(btn, s);
      break;
    case 'toggle': {
      s.active = !s.active;
      saveChanges(
        s.active ? 'Service visible to clients' : 'Service hidden · Existing bookings are unchanged',
      );
      const target =
        $('.service-row[data-id="' + s.id + '"] [role=switch]') || $('.filters [aria-pressed=true]');
      target.focus({ preventScroll: true });
      break;
    }
    case 'preview':
      clientPreview();
      break;
    case 'create':
      editService();
      break;
    case 'edit':
      editService(s);
      break;
    case 'duplicate':
      editService(s, true);
      break;
    case 'close':
      dialog.close();
      break;
    case 'delete':
      if (hasBookings(s)) return;
      modal(
        'Delete service?',
        `<p class="warning">“${escapeText(
          s.name,
        )}” will be removed from your service list. This can’t be undone.</p>
    <div class="line form-actions"><button data-do="close">Cancel</button><button class="danger" data-do="confirm-delete" data-id="${
      s.id
    }">Delete service</button></div>`,
      );
      break;
    case 'confirm-delete':
      if (hasBookings(s)) return;
      services = services.filter((item) => item !== s);
      dialog.close();
      saveChanges('Service deleted');
      ($('.service-row[data-chosen=true] .pick') || $('#empty-list button')).focus();
      break;
  }
});
renderList();
