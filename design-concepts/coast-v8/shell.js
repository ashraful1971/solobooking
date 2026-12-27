// Shared WordPress frame and Coast controls. All links stay inside the prototype.
const screenName = document.body.dataset.page || 'Dashboard';
const entryHash = location.hash;
const $ = (s) => document.querySelector(s);
const menus = [
  ['dashboard', 'Dashboard'],
  ['calendar-alt', 'Solo Booking'],
  null,
  ['admin-post', 'Posts'],
  ['admin-media', 'Media'],
  ['admin-page', 'Pages'],
  ['admin-comments', 'Comments'],
  null,
  ['admin-appearance', 'Appearance'],
  ['admin-plugins', 'Plugins'],
  ['admin-users', 'Users'],
  ['admin-tools', 'Tools'],
  ['admin-settings', 'Settings'],
];
const pages = ['Dashboard', 'Services', 'Bookings', 'Clients', 'Payments', 'Settings'];
$('#adminmenu').innerHTML =
  menus
    .map((m, i) => {
      if (!m)
        return '<li class="wp-not-current-submenu wp-menu-separator"><div class="separator"></div></li>';
      const cls =
        i === 1 ? 'wp-has-submenu wp-has-current-submenu wp-menu-open' : 'wp-not-current-submenu';
      const sub =
        i === 1
          ? '<ul class="wp-submenu wp-submenu-wrap">' +
            pages
              .map((p) => {
                const href = {
                  Dashboard: 'index.html',
                  Services: 'services.html',
                  Bookings: 'bookings.html',
                  Clients: 'clients.html',
                  Payments: 'payments.html',
                  Settings: 'settings.html',
                }[p];
                const current = p === screenName;
                const attrs = href ? ' data-page="' + href + '" href="' + href + '"' : '';
                return (
                  '<li' +
                  (current ? ' class="current"' : '') +
                  '><a' +
                  attrs +
                  (current ? ' class="current" aria-current="page"' : '') +
                  '>' +
                  p +
                  '</a></li>'
                );
              })
              .join('') +
            '</ul>'
          : '';
      return (
        '<li class="' +
        cls +
        ' menu-top"><a class="' +
        cls +
        ' menu-top"><div class="wp-menu-image dashicons-before dashicons-' +
        m[0] +
        '"></div><div class="wp-menu-name">' +
        m[1] +
        '</div></a>' +
        sub +
        '</li>'
      );
    })
    .join('') +
  '<li id="collapse-menu"><button id="collapse-button"><span class="collapse-button-icon"></span><span class="collapse-button-label">Collapse Menu</span></button></li>';
$('#collapse-button').onclick = () => document.body.classList.toggle('folded');
$('#wp-admin-bar-root-default').innerHTML = [
  ['wp-logo', ''],
  ['site-name', 'solobooking.test - Local Dev'],
  ['updates', '1'],
  ['search-toggle', 'Ctrl+K'],
  ['comments', '0'],
  ['new-content', 'New'],
]
  .map(
    ([id, txt]) =>
      '<li id="wp-admin-bar-' +
      id +
      '"><a class="ab-item"><span class="ab-icon"></span><span class="ab-label">' +
      txt +
      '</span></a></li>',
  )
  .join('');
const paths = {
  page: 'M5 3h9l5 5v13H5ZM14 3v6h5M9 13h6M9 17h4',
  code: 'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
  sparkle: 'M10 4c0 5 3 8 8 8-5 0-8 3-8 8 0-5-3-8-8-8 5 0 8-3 8-8ZM19 2v6M16 5h6',
  retry: 'M4 11a8 8 0 1 1 1 5M4 4v7h7',
  alert: 'M11 4a1.2 1.2 0 0 1 2 0l9 15q1 2-1 2H3q-2 0-1-2ZM12 9v5m0 3v.3',
  people:
    'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM3 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M17 5a4 4 0 0 1 0 7M19 15q3 1 3 6',
  layers: 'm2 8 10-5 10 5-10 5L2 8Zm0 5 10 5 10-5M2 17l10 5 10-5',
  card: 'M3 5h18q1 0 1 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 1-2ZM2 10h20M6 15h4',
  cash: 'M2 5h20v14H2ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM2 9q4 0 4-4m12 0q0 4 4 4M2 15q4 0 4 4m12 0q0-4 4-4',
  hourglass: 'M5 3h14M5 21h14M7 3v3c0 3 3 5 5 6-2 1-5 3-5 6v3M17 3v3c0 3-3 5-5 6 2 1 5 3 5 6v3M10 7h4',

  mail: 'M3 6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM4 6l8 6 8-6',
  phone: 'M7 3H5a2 2 0 0 0-2 2c0 8.8 7.2 16 16 16a2 2 0 0 0 2-2v-3l-5-2-2 2c-3-1.3-5-3.3-6-6l2-2-2-5Z',
  rebook: 'M5 5h14q2 0 2 2v5M3 17V7q0-2 2-2m2-2v4m10-4v4M3 10h18m-4 4v8m-4-4h8m-18-1q0 3 2 3h5',

  download: 'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  funnel: 'M3 5h18M6 12h12M9 19h6',
  eye: 'M2 12s3.4-7 10-7 10 7 10 7-3.4 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15.5 15.5 21 21',
  edit: 'M14 5l5 5M4 15 16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1Z',
  copy: 'M9 8h10q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2V10q0-2 1-2ZM4 16q-1 0-1-2V5q0-2 2-2h9q2 0 2 2',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
  more: 'M4 12a.75.75 0 1 1 1.5 0 .75.75 0 0 1-1.5 0M11.25 12a.75.75 0 1 1 1.5 0 .75.75 0 0 1-1.5 0M18.5 12a.75.75 0 1 1 1.5 0 .75.75 0 0 1-1.5 0',

  play: 'M7 4.8Q7 3.6 8.4 4.4L20 11.2Q21.2 12 20 12.8L8.4 19.6Q7 20.4 7 19.2Z',
  pause: 'M7 5v14M17 5v14',
  replay: 'M4 11A8 8 0 1 1 6 18M4 4v7h7',
  down: 'M6 9l6 6 6-6',

  sliders:
    'M3 7h4m5 0h9M3 17h10m5 0h3 M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  list: 'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm2-3v6m10-6v6M3 11h18m-13 5h.5m3.5 0h.5',
  bell: 'M5 10a7 7 0 1 1 14 0c0 5 3 5 2 7H3c-1-2 2-2 2-7Zm5 10q2 3 4 0',
  trend: 'M3 19h18M5 15v-4m7 4V5m7 10V8',
  clock: 'M12 7v5l3 2 M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  plus: 'M12 4v16M4 12h16',
  link: 'M9 15l6-6m-4-2 2.6-2.6a4.3 4.3 0 0 1 6 6L17 13m-4 4-2.6 2.6a4.3 4.3 0 0 1-6-6L7 11',
  left: 'm15 6-6 6 6 6',
  right: 'm9 6 6 6-6 6',
  x: 'M6 6l12 12M6 18 18 6',
  check: 'm5 12 4 4L19 6',
};
const icon = (k) =>
  '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>';
document.querySelectorAll('[data-icon]').forEach((i) => (i.outerHTML = icon(i.dataset.icon)));

let timer;
const dialog = $('#modal');
function modal(title, body) {
  dialog.innerHTML =
    '<div class="line"><h2 id="modal-title">' +
    title +
    '</h2><button class="icon" aria-label="Close" data-do="close">' +
    icon('x') +
    '</button></div>' +
    body;
  if (!dialog.open) dialog.showModal();
  else dialog.querySelector('[data-do=close]').focus();
}
function message(text) {
  const host = $('#toast');
  host.classList.toggle('bad-news', /couldn.t|not saved|only on this page/i.test(text));
  host.replaceChildren();
  if (!host.classList.contains('bad-news')) host.insertAdjacentHTML('afterbegin', icon('check'));
  host.append(document.createTextNode(text));
  $('#toast').classList.add('visible');
  clearTimeout(timer);
  timer = setTimeout(() => $('#toast').classList.remove('visible'), 2400);
}

function placeSettings() {
  const menu = $('#settings');
  if (menu.hidden) return;
  menu.style.left = menu.style.right = '';
  const bounds = menu.getBoundingClientRect();
  if (bounds.left < 10 || bounds.right > innerWidth - 10) {
    const anchor = menu.offsetParent.getBoundingClientRect().left;
    const x = Math.max(10, Math.min(anchor, innerWidth - menu.offsetWidth - 10));
    menu.style.left = x - anchor + 'px';
    menu.style.right = 'auto';
  }
}
window.addEventListener('resize', placeSettings);
function toggleSettings(open) {
  $('#settings').hidden = !open;
  if (open) placeSettings();
  $('.switcher').setAttribute('aria-expanded', String(open));
}
function layout() {
  $('#coast').classList.toggle('coastal', $('#use-art').checked);
  const reduce = $('#reduce-motion').checked;
  $('#coast').classList.toggle('still', reduce);
  const showBar = $('#use-bar').checked;
  const focus = document.activeElement;
  $('#coast').classList.toggle('with-bar', showBar);
  $('#coast').classList.toggle('no-icons', !$('#use-icons').checked);
  if ($('#stats')) $('#stats').hidden = !$('#use-stats').checked;
  $('#brandbar').hidden = !showBar;
  const tools = showBar ? $('#bar-tools') : $('#header-tools');
  const stats = showBar ? $('#header-tools') : $('#footer-stats');
  if ($('#tools').parentElement !== tools) {
    tools.append($('#tools'));
    if ($('#stats')) stats.append($('#stats'));
    if (focus.closest('.preferences')) focus.focus({ preventScroll: true });
  }
  const opts = new URLSearchParams(location.search);
  const section = location.hash;
  if (opts.get('preview') === 'day') opts.delete('preview');
  for (const key of ['bar', 'stats', 'icons', 'art', 'motion']) opts.delete(key);
  if (!$('#use-art').checked) opts.set('art', '0');
  if (reduce) opts.set('motion', '0');
  if (showBar) opts.set('bar', '1');
  if (!$('#use-stats').checked) opts.set('stats', '0');
  if (!$('#use-icons').checked) opts.set('icons', '0');
  if (document.body.classList.contains('folded')) opts.set('folded', '1');
  else opts.delete('folded');
  updateLinks(opts);
  placeSettings();
  if (location.protocol !== 'file:')
    history.replaceState(
      null,
      '',
      location.pathname +
        (opts.size ? '?' + opts : '') +
        (['Settings', 'Admin previews'].includes(screenName) ? section : ''),
    );
}
document.body.classList.toggle('folded', options.has('folded'));
$('#reduce-motion').checked = options.get('motion') === '0';
$('#use-bar').checked = options.get('bar') === '1';
$('#use-art').checked = options.get('art') !== '0';
$('#use-stats').checked = options.get('stats') !== '0';
$('#use-icons').checked = options.get('icons') !== '0';
$('#settings').addEventListener('change', layout);
document.addEventListener('click', (e) => {
  if (!e.target.closest('.preferences')) toggleSettings(false);
});
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('.preferences')) toggleSettings(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('#settings').hidden) {
    toggleSettings(false);
    $('.switcher').focus();
  }
});
layout();

function updateLinks(params) {
  const query = new URLSearchParams(params);
  for (const key of ['state', 'open', 'step']) query.delete(key);
  for (const link of document.querySelectorAll('#adminmenu a[data-page]'))
    link.href = link.dataset.page + (query.size ? '?' + query : '');
}
$('#collapse-button').addEventListener('click', layout);

// Mirror the WordPress menu on small screens and when the sidebar is collapsed.
$('#wp-admin-bar-root-default').insertAdjacentHTML(
  'afterbegin',
  '<li id="wp-admin-bar-menu-toggle"><a class="ab-item" href="#adminmenu" role="button" aria-label="Menu" aria-expanded="false" aria-controls="adminmenu"><span class="ab-icon"></span></a></li>',
);
const mobileMenu = $('#wp-admin-bar-menu-toggle a');
function showNavigation(show) {
  if (show && document.body.classList.contains('folded')) $('#collapse-button').click();
  document.body.classList.toggle('wp-responsive-open', show);
  mobileMenu.setAttribute('aria-expanded', String(show));
}
mobileMenu.onclick = (e) => {
  e.preventDefault();
  showNavigation(!document.body.classList.contains('wp-responsive-open'));
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('wp-responsive-open')) {
    showNavigation(false);
    mobileMenu.focus();
  }
});
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#adminmenumain,#wp-admin-bar-menu-toggle')) showNavigation(false);
});
const soloMenu = $('#adminmenu li.wp-has-submenu');
for (const name of ['pointerenter', 'focusin', 'pointerleave', 'focusout'])
  soloMenu.addEventListener(name, () => {
    soloMenu.classList.toggle(
      'opensub',
      document.body.classList.contains('folded') && ['pointerenter', 'focusin'].includes(name),
    );
  });
