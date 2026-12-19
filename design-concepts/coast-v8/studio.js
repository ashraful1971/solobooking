// Review only. Each launch starts a separate set of fixtures for this tab.
const examples = {
  pages: [
    [
      'Dashboard',
      'calendar',
      ['Default'],
      ['First booking', 'empty'],
      ['Loading', 'loading'],
      ['Error', 'error'],
    ],
    [
      'Services',
      'layers',
      ['Default'],
      ['Empty', 'blank'],
      ['No results', 'no-results'],
      ['Loading', 'loading'],
      ['Error', 'error'],
    ],
    [
      'Bookings',
      'clock',
      ['Default'],
      ['Empty', 'empty'],
      ['No results', 'no-results'],
      ['Loading', 'loading'],
      ['Error', 'error'],
    ],
    [
      'Clients',
      'people',
      ['Default'],
      ['Empty', 'empty'],
      ['No results', 'no-results'],
      ['Loading', 'loading'],
      ['Error', 'error'],
    ],
    [
      'Payments',
      'card',
      ['Default'],
      ['Empty', 'empty'],
      ['No results', 'no-results'],
      ['Loading', 'loading'],
      ['Error', 'error'],
    ],
    [
      'Settings',
      'sliders',
      ['Default'],
      ['New profile', 'blank'],
      ['Loading', 'loading'],
      ['Error', 'error'],
    ],
  ],
  dialogs: [
    ['Dashboard', 'calendar', ['Day preview', 'day'], ['Date range', 'dates'], ['Booking page', 'page']],
    [
      'Services',
      'layers',
      ['New', 'new-service'],
      ['Edit', 'edit-service'],
      ['Client preview', 'service-preview'],
      ['Delete', 'delete-service'],
    ],
    ['Bookings', 'clock', ['New', 'new-booking'], ['Details', 'booking'], ['Cancel booking', 'cancel']],
    ['Clients', 'people', ['History', 'history'], ['Book again', 'rebook']],
    ['Payments', 'card', ['Receipt', 'receipt'], ['Record cash', 'cash']],
    [
      'Settings',
      'sliders',
      ['Add time off', 'timeoff'],
      ['Stripe setup', 'stripe'],
      ['Email preview', 'template'],
    ],
  ],
  feedback: [
    ['First booking', 'calendar', ['Ready to share', 'empty'], ['Booking confirmed', 'success']],
    [
      'Booking conflicts',
      'clock',
      ['Time no longer available', 'slot-taken'],
      ['No open slots', 'unavailable'],
    ],
    ['Save settings', 'sliders', ['Unsaved changes', 'unsaved'], ['Save failed', 'save-error']],
    ['Publishing', 'page', ['Publish failed', 'publish-error'], ['Publish confirmation', 'publish']],
    ['Payments', 'card', ['Method required', 'blocked'], ['Record cash', 'cash']],
    [
      'Dashboard clock',
      'clock',
      ['Fast clock (60×)', 'live'],
      ['In progress', 'active'],
      ['Quiet day', 'quiet'],
    ],
  ],
};
const routes = {
  Dashboard: 'index',
  Services: 'services',
  Bookings: 'bookings',
  Clients: 'clients',
  Payments: 'payments',
  Settings: 'settings',
};
const states = [
  'loading',
  'error',
  'no-results',
  'success',
  'slot-taken',
  'save-error',
  'unsaved',
  'unavailable',
  'publish-error',
];
function previewURL(destination, key) {
  const page = routes[destination] || destination;
  const url = new URL($('[data-page="' + page + '.html"]').href);
  const demo = ['start', 'ready', 'blocked', 'empty', 'blank', 'quiet', 'active'].includes(key)
    ? key
    : ['publish', 'publish-error'].includes(key)
    ? 'ready'
    : 'sample';
  const params = url.searchParams;
  params.set('demo', demo);
  params.set(
    'review',
    ['#feedback', '#dialogs'].includes(location.hash) ? location.hash.slice(1) : 'pages',
  );
  params.set('run', Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
  if (['live', 'day'].includes(key)) params.set('preview', key);
  else if (key === 'publish-error') {
    params.set('open', 'publish');
    params.set('state', key);
  } else if (states.includes(key)) params.set('state', key);
  else if (key && demo !== key) params.set('open', key);
  if (key === 'timeoff') url.hash = 'availability/time-off';
  if (key === 'template') url.hash = 'templates';
  if (key === 'stripe') url.hash = 'payments';
  return url.href;
}
const launch = (dest, [label, key], detail = false) =>
  `<a data-dest="${dest}" data-scene="${key || 'default'}" href="${previewURL(dest, key)}" class="${
    detail ? 'scene-link' : 'scene-btn'
  }">${label}${detail ? icon('right') : ''}</a>`;
function display() {
  const tab = Object.hasOwn(examples, location.hash.slice(1)) ? location.hash.slice(1) : 'pages';
  document
    .querySelectorAll('[data-section]')
    .forEach((btn) => btn.setAttribute('aria-pressed', btn.dataset.section === tab));
  $('#gallery').innerHTML = examples[tab]
    .map(([title, symbol, ...items], i) => {
      const dest =
        tab === 'feedback'
          ? ['Dashboard', 'Bookings', 'Settings', 'Dashboard', 'Dashboard', 'Dashboard'][i]
          : title;
      return `<div class="preview-row"><h2>${icon(symbol)}${title}</h2><div>${items
        .map((item) => {
          const [label, key] = item;
          if (key === 'cash') return launch('Payments', item);
          return launch(dest, item);
        })
        .join('')}</div></div>`;
    })
    .join('');
  $('#steps').innerHTML = [
    ['Ready to publish', 'ready'],
    ['Payment setup required', 'blocked'],
    ['Waiting for a first booking', 'empty'],
  ]
    .map((s) => launch('Dashboard', s, true))
    .join('');
  $('#page-scenes').innerHTML = [
    ['Manage & share', 'page'],
    ['Page preview', 'preview'],
    ['Block & shortcode', 'embed'],
    ['WordPress editor', 'block'],
  ]
    .map((s) => launch('Dashboard', s, true))
    .join('');
}
$('#start').onclick = () => location.assign(previewURL('Dashboard', 'start'));
$('#visit-dashboard').onclick = () => $('[data-page="index.html"]').click();
$('#coast').addEventListener('click', (event) => {
  const btn = event.target.closest('button');
  if (!btn) return;
  if (btn.dataset.do === 'settings') toggleSettings($('#settings').hidden);
  if (btn.dataset.section) {
    history.replaceState(null, '', '#' + btn.dataset.section);
    display();
  }
});
$('#settings').addEventListener('change', display);
$('#collapse-button').addEventListener('click', display);
window.addEventListener('pageshow', display);
window.addEventListener('hashchange', display);
display();
