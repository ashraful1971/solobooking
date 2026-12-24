// Coast V8 only. Use the actual setup response and WordPress URLs in production.
(() => {
  const root = $('#coast'),
    head = $('.workspace header'),
    home = screenName === 'Dashboard';
  const storePage = storePrefix + '-page';
  const pageName = 'Book an appointment',
    pageURL = 'https://example.com/book-an-appointment/';
  const embed = '[solo-booking]';
  const active = () => services.filter((s) => s.active);
  const hasHours = () => owner.availability.some((day) => day.length);
  const blocked = () => !owner.accept_cash && !owner.cardReady && active().some((s) => deposit(s) > 0);
  const firstRun = () => !active().length || !hasHours() || !published || blocked();
  const link = (page, hash = '', params = {}) => {
    const url = new URL($('[data-page="' + page + '.html"]').href);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    url.hash = hash;
    return url.href;
  };
  function readPage() {
    try {
      return sessionStorage.getItem(storePage) === 'live' || !['start', 'blank', 'ready'].includes(demo);
    } catch {
      return !['start', 'blank', 'ready'].includes(demo);
    }
  }
  let published = readPage(),
    state = previewState,
    justPublished = false;
  const panel = document.createElement('div');
  panel.id = 'alternate';
  panel.hidden = true;
  head.after(panel);
  const control = (action, text, symbol, cls = '') =>
    `<button type="button" class="${cls}" data-admin="${action}">${
      symbol ? icon(symbol) : ''
    }${text}</button>`;
  const badge = (title, done = false) =>
    `<span class="page-status ${done ? 'live' : ''}">${title}</span>`;
  const mark = (symbol, accent = '') => `<span class="coast-mark ${accent}">${icon(symbol)}</span>`;
  const previewControls = $('#settings');
  const hubURL = new URL('index2.html', location.href);
  function reviewURL() {
    const url = new URL(hubURL);
    const tab = options.get('review');
    if (['feedback', 'dialogs'].includes(tab)) url.hash = tab;
    const layout = new URLSearchParams(location.search);
    for (const key of ['bar', 'folded', 'art', 'motion', 'stats', 'icons'])
      if (layout.has(key)) url.searchParams.set(key, layout.get(key));
    return url.href;
  }
  const studioLink = document.createElement('a');
  studioLink.className = 'review-link';
  studioLink.innerHTML = icon('layers') + 'Admin previews';
  studioLink.href = reviewURL();
  previewControls.append(studioLink);
  function removeParam(name) {
    const url = new URL(location.href);
    url.searchParams.delete(name);
    if (location.protocol !== 'file:') history.replaceState(null, '', url);
  }
  if (options.has('review')) {
    const trail = document.createElement('div');
    trail.className = 'studio-trail';
    trail.innerHTML = `<a href="index2.html">${icon('left')}All previews</a><span>${
      {
        start: 'First setup',
        ready: 'Ready to publish',
        empty: 'Before the first booking',
        blank: 'New business',
        quiet: 'Quiet day',
        active: 'Session in progress',
        blocked: 'Payment setup',
      }[demo] || 'Sample business'
    }</span>`;
    trail.querySelector('a').href = reviewURL();
    head.before(trail);
  }
  function syncReviewLinks() {
    studioLink.href = reviewURL();
    const trailLink = $('.studio-trail a');
    if (trailLink) trailLink.href = studioLink.href;
  }
  previewControls.addEventListener('change', syncReviewLinks);
  $('#collapse-button').addEventListener('click', syncReviewLinks);
  // Setup routes open the same service editor and settings used by established owners.
  const guided = options.get('step');
  if (guided && !home) {
    const bar = document.createElement('div');
    bar.className = 'setup-return';
    bar.innerHTML = `<a href="${link('index')}">${icon('left')}Back to setup</a><span>${
      screenName === 'Services'
        ? 'Add an active service to continue.'
        : guided === 'hours'
        ? 'Save your regular working hours to continue.'
        : 'Enable a payment method to continue.'
    }</span>`;
    head.before(bar);
  }
  function openingSteps() {
    const offered = active();
    const days = owner.availability.filter((r) => r.length).length;
    const ready = offered.length && hasHours() && !blocked();
    const steps = [
      [
        'service',
        'Add a service',
        offered.length
          ? offered.length +
            ' active · ' +
            escapeText(offered[0].name) +
            (offered.length > 1 ? ' and more' : '')
          : 'Give clients a choice of what to book, how long it takes and what it costs.',
        !!offered.length,
        services.length ? 'View services' : 'Add service',
      ],
      [
        'hours',
        'Set your hours',
        hasHours()
          ? days +
            (days === 1 ? ' day' : ' days') +
            ' a week · ' +
            escapeText(owner.business_timezone.replaceAll('_', ' '))
          : 'Choose the days and times you’re available.',
        hasHours(),
        'Set hours',
      ],
      ...(blocked()
        ? [
            [
              'payment',
              'Choose a payment method',
              'Your services require a deposit. Accept cash or set up Stripe to take bookings.',
              false,
              'Set up payments',
            ],
          ]
        : []),
      [
        'publish',
        'Publish your booking page',
        published
          ? 'Your booking page is published.'
          : 'Create a WordPress page you can share with clients.',
        published,
        'Review page',
      ],
    ];
    const done = steps.filter((item) => item[3]).length;
    return `<section class="panel launch">
   <div class="launch-art"><span class="launch-label">${icon('sparkle')}Getting started</span>
   <h2>Let’s open your calendar</h2><p>${done} of ${steps.length} steps complete</p>
   <div class="segments" aria-hidden="true">${steps
     .map((_, i) => '<i class="' + (i < done ? 'filled' : '') + '"></i>')
     .join('')}</div></div>
   <div class="step-list">${steps
     .map(([id, label, desc, complete, action], i) => {
       const next = i === steps.findIndex((s) => !s[3]);
       const disabled = id === 'publish' && !ready;
       return `<div class="launch-step ${complete ? 'done' : next ? 'now' : ''}"><span class="step-no">${
         complete ? icon('check') : i + 1
       }</span>
    <span><b>${label}</b><small>${desc}</small></span>
    <button type="button" data-admin="${complete && id === 'publish' ? 'page' : id}" class="${
      next ? 'primary' : complete ? 'plain' : ''
    }" ${!complete && disabled ? 'disabled' : ''}>${
      complete
        ? (id === 'publish' ? 'Manage' : 'Edit') + icon('right')
        : action + (next ? icon('arrow') : '')
    }</button></div>`;
     })
     .join('')}</div>
   ${
     !blocked()
       ? `<div class="launch-option">${icon('card')}<span>${
           owner.cardReady
             ? 'Card payments enabled'
             : owner.accept_cash
             ? 'Cash payments enabled'
             : 'Only free bookings are available'
         }</span>${control(
           'payment',
           owner.cardReady ? 'Manage payments' : 'Set up Stripe',
           null,
           'plain',
         )}</div>`
       : ''
   }
  </section>`;
  }
  function pageCard() {
    const offered = active();
    return `<aside class="panel page-sample">
   <div class="line card-line"><h2>Booking page</h2>${badge(
     published ? 'Published' : 'Not published',
     published,
   )}</div>
   <div class="mini-profile"><span>${escapeText(init(owner.name))}</span><div><b>${escapeText(
     owner.business_name || owner.name,
   )}</b><small>${
     owner.business_name ? 'with ' + escapeText(owner.name) : 'Book an appointment'
   }</small></div></div>
   <div class="mini-services">${
     offered.length
       ? offered
           .slice(0, 3)
           .map(
             (s) =>
               `<div class="line"><b>${escapeText(s.name)}</b><small>${duration(
                 s.duration,
               )}</small></div>`,
           )
           .join('')
       : `<div class="ghost-service" aria-hidden="true"><i></i><i></i><i></i></div><p>Your services will appear here as you add them.</p>`
   }</div>
   ${published ? control('page', 'Manage page', 'page') : control('preview-page', 'Preview page', 'eye')}
   </aside>
   <aside class="panel embed-prompt">${mark(
     'code',
     'sand',
   )}<div><b>Already have a page?</b><p>Add your form with a WordPress block or shortcode.</p>${control(
     'embed',
     'See how',
     null,
     'plain',
   )}</div></aside>`;
  }
  function blank(iconName, title, desc, actions) {
    return `<section class="panel clear-view"><div class="quiet-art">${mark(
      iconName,
    )}</div><h2>${title}</h2><p>${desc}</p><div class="actions">${actions}</div></section>`;
  }
  function firstBooking() {
    return `<div class="columns welcome"><section class="panel launch"><div class="launch-art">
  <span class="launch-label">${icon('check')}Setup complete</span><h2>Ready for your first booking</h2>
  <p>Your page is ready to share.</p></div><div class="first-link"><h2>Share your booking page</h2><p>Send clients the link or add it to your website.</p>
  ${copyRow(pageURL, 'link')}<small>Sample address · No public page was created.</small></div>
  <div class="launch-option">${icon('calendar')}<span>Booking for a client?</span>${control(
    'appointment',
    'Add a booking',
    null,
    'plain',
  )}</div></section>
  <div class="stack">${pageCard()}</div></div>`;
  }
  function firstScreen() {
    if (home && !visits.length)
      return firstRun()
        ? `<div class="columns welcome">${openingSteps()}<div class="stack">${pageCard()}</div></div>`
        : firstBooking();
    if (screenName === 'Services' && !services.length)
      return blank(
        'layers',
        'Add your first service',
        'Set a duration and price. You can also offer a free introductory call.',
        control('add', 'New service', 'plus', 'primary'),
      );
    if (screenName === 'Bookings' && !visits.length)
      return blank(
        'calendar',
        'Your calendar is clear',
        'Add an appointment yourself or share your page so clients can choose a time.',
        control('page', 'Booking page', 'link') +
          control('appointment', 'New booking', 'plus', 'primary'),
      );
    if (screenName === 'Clients' && !visits.some((b) => b.status !== 'expired'))
      return blank(
        'people',
        'Your first client starts here',
        'Each booking adds the client’s contact details and appointment history automatically.',
        control('appointment', 'New booking', 'plus', 'primary'),
      );
    if (screenName === 'Payments' && !visits.some((b) => b.payment))
      return blank(
        'card',
        'No payments yet',
        'When a client pays or a deposit is due, you’ll see it here.',
        control('payment', 'Payment settings', 'sliders') +
          control('bookings', 'View bookings', 'calendar', 'primary'),
      );
    return '';
  }
  function renderAdmin() {
    root.classList.remove('waiting-state', 'first-dashboard', 'without-records');
    $('#setup-warning')?.remove();
    const waiting = state === 'loading' || state === 'error';
    const html = waiting ? loadingPanel() : firstScreen();
    const empty = home && !visits.length;
    root.classList.toggle('waiting-state', waiting);
    root.classList.toggle('first-dashboard', empty);
    root.classList.toggle('without-records', !!html);
    panel.hidden = !html;
    panel.innerHTML = html;
    $('.workspace>.columns').inert = !!html;
    if (home) {
      if (empty) {
        $('#greeting').textContent = 'Welcome';
        $('#summary').textContent = firstRun() ? 'Set up Solo Booking' : 'Your booking page is ready';
      }
      const group = $('.page-tools');
      group.hidden = !published || empty;
      if (!empty && firstRun()) {
        const reason = !active().length
          ? 'Add an active service'
          : !hasHours()
          ? 'Set your booking hours'
          : blocked()
          ? 'Choose a payment method'
          : 'Publish your booking page';
        const act = !active().length
          ? 'service'
          : !hasHours()
          ? 'hours'
          : blocked()
          ? 'payment'
          : 'publish';
        panel.insertAdjacentHTML(
          'afterend',
          `<div class="setup-return" id="setup-warning">${icon(
            'alert',
          )}<span>${reason} so clients can book online.</span>${control(
            act,
            'Continue',
            null,
            'plain',
          )}</div>`,
        );
      }
    }
    if (waiting) {
      root.setAttribute('aria-busy', String(state === 'loading'));
    } else root.removeAttribute('aria-busy');
  }
  function copyRow(value, mode) {
    const title = mode === 'link' ? 'booking link' : 'shortcode';
    return `<div class="copy-band"><input value="${value}" readonly aria-label="${title}"><button type="button" data-admin="copy-${mode}" aria-label="Copy ${title}">${icon(
      'copy',
    )}Copy</button></div>`;
  }
  async function copy(button, value) {
    const field = button.parentElement.querySelector('input');
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
      else {
        const input = field || document.createElement('input');
        if (!field) {
          input.value = value;
          input.className = 'visually-clipped';
          button.parentElement.append(input);
        }
        const focus = document.activeElement;
        input.select();
        const copied = document.execCommand('copy');
        if (!field) input.remove();
        focus?.focus({ preventScroll: true });
        if (!copied) throw new Error();
      }
      if (!button.dataset.original) button.dataset.original = button.innerHTML;
      button.innerHTML = icon('check') + 'Copied';
      button.setAttribute('aria-label', 'Copied');
      if (!dialog.open) message(value === embed ? 'Shortcode copied' : 'Sample booking link copied');
      clearTimeout(button.resetCopy);
      button.resetCopy = setTimeout(() => {
        button.innerHTML = button.dataset.original;
        if (field) button.setAttribute('aria-label', 'Copy ' + field.getAttribute('aria-label'));
        else button.removeAttribute('aria-label');
      }, 1800);
    } catch {
      if (field) {
        field.select();
      } else {
        manager();
        $('.copy-band input')?.select();
      }
      const band = field?.parentElement || $('.copy-band');
      if (band && !band.nextElementSibling?.classList.contains('copy-error'))
        band.insertAdjacentHTML(
          'afterend',
          '<small class="copy-error" role="status">Text selected. Use your device’s Copy command.</small>',
        );
    }
  }
  function manager() {
    modal(
      'Booking page',
      `<div class="page-dialog">
     <div class="mini-art"><span>${badge(
       published ? 'Published' : 'Not published',
       published,
     )}</span><h3>${pageName}</h3></div>
     ${
       published
         ? `<label class="fine-title">Booking link</label>${copyRow(
             pageURL,
             'link',
           )}<small>Sample address for this preview.</small>`
         : `<p>Create a WordPress page for your booking form, or add it to a page you already have.</p>`
     }
     <div class="page-actions">${control('preview-page', 'Preview page', 'eye')}${
       published
         ? control('block', 'Edit page', 'edit')
         : control('publish', 'Create page', 'plus', 'primary')
     }</div>
     ${goRow('embed', 'code', 'Add to an existing page', 'Use a WordPress block or copy the shortcode.')}
     ${goRow('form', 'form', 'Booking form settings', 'Choose a form design and confirmation message.')}
   </div>`,
    );
  }
  function goRow(act, symbol, label, desc) {
    return `<button type="button" class="go-row" data-admin="${act}">${icon(
      paths[symbol] ? symbol : 'list',
    )}<span><b>${label}</b><small>${desc}</small></span>${icon('right')}</button>`;
  }
  function pagePreview() {
    modal(
      'Page preview',
      `<div class="page-dialog">
    <div class="mini-art"><h3>${pageName}</h3><p>${escapeText(
      owner.business_name || owner.name,
    )}</p></div>
    ${owner.bio ? '<p>' + escapeText(owner.bio) + '</p>' : ''}
    <div class="mini-services">${
      active()
        .map(
          (s) =>
            `<div class="line"><span><b>${escapeText(s.name)}</b><small>${duration(
              s.duration,
            )}</small></span><b>${priceLabel(s.price)}</b></div>`,
        )
        .join('') || '<p>Active services will appear here once you add one.</p>'
    }</div>
    <a class="visitor-link" target="_blank" rel="opener" href="${escapeText(visitorURL())}">${icon(
      'eye',
    )}Try the visitor form ${icon('arrow')}</a>
    <small>Opens in a new tab. Booking and payment are simulated.</small>
    <div class="page-actions">${control('page', 'Manage page', 'left')}${control(
      'close',
      'Done',
      'check',
      'primary',
    )}</div></div>`,
    );
  }
  function embedGuide() {
    modal(
      'Add your booking form',
      `<div class="page-dialog">
    <h3>Booking form block</h3><p>In the WordPress editor, choose <b>+</b>, search for <b>Booking form</b> and insert the Solo Booking block.</p>
    ${goRow(
      'block',
      'layers',
      'See the block in the editor',
      'Preview the placeholder shown while editing.',
    )}
    <h3>Shortcode</h3><p>Paste this into a Shortcode block on any page or post.</p>${copyRow(
      embed,
      'shortcode',
    )}
    <small>Use one method per page. Publish the page to make the form visible.</small>
    <div class="page-actions">${control('page', 'Booking page', 'left')}${control(
      'close',
      'Done',
      'check',
      'primary',
    )}</div></div>`,
    );
  }
  function blockEditor() {
    modal(
      'WordPress editor preview',
      `<div class="page-dialog block-preview"><div class="block-canvas">
    <div class="block-strip"><span class="dashicons dashicons-wordpress"></span>Pages ${icon(
      'right',
    )} ${pageName}</div>
    <div class="block-inner"><h3>${pageName}</h3><section class="block-placeholder">
    <b>${icon('calendar')}Booking form</b>
    <p>Clients will see your booking form on the published page. Change services and availability in Solo Booking.</p>
    ${control('form', 'Open settings', 'sliders')}</section></div></div>
   <small>The block uses your saved Solo Booking settings. This editor is a preview.</small>
   <div class="page-actions">${control('embed', 'How to embed', 'left')}${control(
     'preview-page',
     'Preview page',
     'eye',
     'primary',
   )}</div>
  </div>`,
    );
  }
  function publish() {
    if (published) return manager();
    modal(
      'Create your booking page?',
      `<div class="page-dialog">
    <div class="mini-art"><h3>${pageName}</h3><p>WordPress page · Booking form block</p></div>
    <p>Solo Booking looks for an existing booking page first. If there isn’t one, it creates and publishes a new page.</p>
    <small>Simulation only. Your WordPress site won’t change.</small>
    <div class="page-actions">${control('close', 'Cancel')}${control(
      'confirm-page',
      'Create page',
      'check',
      'primary',
    )}</div></div>`,
    );
  }
  let publishing = false;
  async function createPage(btn) {
    if (publishing || published) return;
    publishing = true;
    btn.disabled = true;
    btn.textContent = 'Creating…';
    await new Promise((resolve) => setTimeout(resolve, 480));
    publishing = false;
    if (!btn.isConnected || !dialog.open) return;
    try {
      if (state === 'publish-error') {
        state = '';
        removeParam('state');
        throw new Error();
      }
      sessionStorage.setItem(storePage, 'live');
    } catch {
      if (!$('.page-problem'))
        btn.parentElement.insertAdjacentHTML(
          'beforebegin',
          '<p class="page-problem" role="alert">We couldn’t create the page. Your setup is saved. Try again.</p>',
        );
      btn.disabled = false;
      btn.textContent = 'Try again';
      return;
    }
    published = true;
    justPublished = true;
    renderAdmin();
    modal(
      'Booking page created',
      `<div class="page-dialog">
    <div class="mini-art">${badge('Published', true)}<h3>${pageName}</h3></div>
    <p>${
      firstRun()
        ? 'Your page is ready. Finish setup to start taking bookings.'
        : 'Your page is ready to share with clients.'
    }</p>
    ${copyRow(pageURL, 'link')}<small>Sample link only. Nothing was published to WordPress.</small>
    <div class="page-actions">${control('preview-page', 'Preview page', 'eye')}${control(
      'close',
      'Done',
      'check',
      'primary',
    )}</div></div>`,
    );
  }

  function loadingPanel() {
    if (state === 'error')
      return blank(
        'alert',
        'We couldn’t load ' + (home ? 'your dashboard' : screenName.toLowerCase()),
        'Check your connection and try again. Your saved data is unchanged.',
        control('retry', 'Try again', 'retry', 'primary'),
      );
    const bars = (size = '') => '<i class="wash ' + size + '"></i>';
    const row =
      '<div class="sk-line">' +
      bars('disk') +
      '<div>' +
      bars() +
      bars('short') +
      '</div>' +
      bars('cap') +
      '</div>';
    const rows = row.repeat(6);
    return `<div class="loading-note line" role="status"><span>Loading ${screenName.toLowerCase()}…</span>${
      recovering ? '' : control('retry', 'Show loaded page', 'arrow', 'plain')
    }</div>
   <div class="columns skeleton" aria-hidden="true"><div class="stack">${
     home ? bars('art') : ''
   }<div class="panel">${bars('heading') + rows}</div></div>
   <div class="panel">${bars('art') + row + bars('heading') + bars('short')}</div></div>`;
  }
  let recovering = false;
  function retry() {
    if (recovering) return;
    recovering = true;
    state = 'loading';
    renderAdmin();
    setTimeout(() => {
      recovering = false;
      state = '';
      removeParam('state');
      renderAdmin();
      message(screenName + ' loaded');
      $('h1').tabIndex = -1;
      $('h1').focus({ preventScroll: true });
    }, 650);
  }
  function returnToSetup() {
    if (!guided) return;
    const bar = $('.setup-return');
    const completed =
      guided === 'service' ? active().length : guided === 'hours' ? hasHours() : !blocked();
    if (!completed) {
      bar.querySelector('span').textContent =
        guided === 'service'
          ? 'Make a service active to complete this step.'
          : guided === 'hours'
          ? 'Turn on at least one day to complete this step.'
          : 'Choose cash or set up Stripe to continue.';
      return;
    }
    location.assign(link('index', '', { state: 'progress' }));
  }
  document.addEventListener('coast:records', () => {
    renderAdmin();
    returnToSetup();
  });
  document.addEventListener('coast:saved', returnToSetup);
  // The same failure UI handles a simulated save problem and a browser storage failure.
  window.coastSaveProblem = (retrySave) => {
    const footer = $('#save-line');
    $('#save-problem')?.remove();
    footer.insertAdjacentHTML(
      'beforebegin',
      `<div class="inline-problem" id="save-problem" role="alert">${icon(
        'alert',
      )}<span><b>Changes weren’t saved</b><small>Your draft is still here. Check your connection and retry.</small></span><button type="button">Try again</button></div>`,
    );
    const button = $('#save-problem button');
    button.onclick = () => {
      $('#save-problem').remove();
      retrySave();
    };
    button.focus();
    button.scrollIntoView({ block: 'center' });
  };
  window.coastSaveBlocked = (retrySave) => {
    $('#save-problem')?.remove();
    if (state !== 'save-error') return false;
    state = '';
    removeParam('state');
    window.coastSaveProblem(retrySave);
    return true;
  };
  document.addEventListener(
    'click',
    (event) => {
      const btn = event.target.closest('[data-admin]');
      if (!btn) return;
      event.preventDefault();
      event.stopPropagation();
      toggleSettings(false);
      switch (btn.dataset.admin) {
        case 'close':
          dialog.close();
          break;
        case 'page':
          manager();
          break;
        case 'preview-page':
          pagePreview();
          break;
        case 'embed':
          embedGuide();
          break;
        case 'block':
          blockEditor();
          break;
        case 'publish':
          publish();
          break;
        case 'confirm-page':
          createPage(btn);
          break;
        case 'copy-link':
          copy(btn, pageURL);
          break;
        case 'copy-shortcode':
          copy(btn, embed);
          break;
        case 'form':
          dialog.close();
          if (screenName === 'Settings') navigate('booking-form');
          else location.assign(link('settings', 'booking-form'));
          break;
        case 'service':
          location.assign(
            link('services', '', {
              step: 'service',
              ...(!services.length ? { open: 'new-service' } : {}),
            }),
          );
          break;
        case 'add':
          editService();
          break;
        case 'hours':
          location.assign(link('settings', 'availability', { step: 'hours' }));
          break;
        case 'payment':
          location.assign(link('settings', 'payments', home && firstRun() ? { step: 'payment' } : {}));
          break;
        case 'appointment':
          if (home) location.assign(link('bookings', 'new'));
          else openBookingForm();
          break;
        case 'bookings':
          location.assign(link('bookings'));
          break;
        case 'retry':
          retry();
          break;
      }
    },
    true,
  );
  // Keyboard and pointer users return to the same control when a dialog closes.
  let caller;
  for (const event of ['click', 'keydown'])
    document.addEventListener(
      event,
      (e) => {
        if (dialog.open || e.target.closest('dialog')) return;
        const target = e.target.closest('button,a,input,select');
        if (target) caller = target;
      },
      true,
    );
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    if (justPublished) {
      justPublished = false;
      message('Booking page created in this preview');
    }
    if (!document.activeElement || document.activeElement === document.body) {
      const target =
        caller?.isConnected && caller.getClientRects().length
          ? caller
          : $('.workspace header button:not([disabled])');
      target?.focus({ preventScroll: true });
    }
  });
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog || dialog.querySelector('form')) return;
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close();
  });
  function showScene() {
    if (state === 'progress') {
      message('Setup updated');
      removeParam('state');
    }
    if (state === 'no-results' && $('#query')) {
      $('#query').value = 'No matching example';
      $('#query').dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (state === 'unavailable' && screenName === 'Bookings') {
      openBookingForm();
      const date = $('#reservation [name=date]');
      date.value = isoDay(19);
      date.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (['save-error', 'unsaved'].includes(state) && screenName === 'Settings') {
      const field = $('[name=business_name]');
      field.value = 'Bennett Studio';
      field.dispatchEvent(new Event('input', { bubbles: true }));
      if (state === 'save-error') submitSettings();
    }
    if (state === 'success' && home) {
      const sample = $('#review');
      if (sample) {
        sample.click();
        $('#modal [data-do=approve]')?.click();
      }
    }
    if (state === 'slot-taken' && screenName === 'Bookings') {
      openBookingForm();
      $('#times [data-start]')?.click();
      const f = $('#reservation').elements;
      f.client.value = 'Sam Rivera';
      f.phone.value = '+1 202 555 0140';
      f.email.value = 'sam@example.com';
      $('#reservation').requestSubmit();
    }
    if (!previewDialog) return;
    const common = {
      page: manager,
      embed: embedGuide,
      block: blockEditor,
      publish,
      preview: pagePreview,
    };
    if (Object.hasOwn(common, previewDialog)) {
      common[previewDialog]();
      if (state === 'publish-error') $('#modal [data-admin=confirm-page]')?.click();
    } else {
      const selectors = {
        'new-service': '[data-do=create]',
        'edit-service': '.detail-actions [data-do=edit]',
        'service-preview': '[data-do=preview]',
        'new-booking': '[data-do=new]',
        booking: '.visit-row',
        history: '[data-do=history]',
        rebook: '[data-do=rebook]',
        receipt: '.pay-row',
        cash: '#cash-list [data-payment]',
        template: '[data-do=preview]',
        timeoff: '#exceptions',
        stripe: '#cardReady',
        dates: '#week-title',
        cancel: '.visit-row',
        'delete-service': '.service-row:last-child [data-do=options]',
      };
      if (Object.hasOwn(selectors, previewDialog)) $(selectors[previewDialog])?.click();
      if (previewDialog === 'delete-service') $('#more-actions [data-do=delete]')?.click();
      if (previewDialog === 'cancel') $('#modal [data-op=cancel]')?.click();
      if (previewDialog === 'cash') $('#modal [data-do=collect]')?.click();
      if (previewDialog === 'dates') $('#ranges [data-do=period-custom]')?.click();
    }
  }
  renderAdmin();
  showScene();
  window.addEventListener('pageshow', (ev) => {
    if (ev.persisted && published !== readPage()) location.reload();
  });
})();
