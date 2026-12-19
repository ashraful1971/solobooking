// Browser checks for the standalone concept only. No WordPress account required.
const { chromium } = require('../../wp-content/plugins/solobooking/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
// Prefer the selected or bundled browser. Local development may have a different cached revision.
async function launch() {
  if (process.env.CHROMIUM_PATH) return chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    return await chromium.launch();
  } catch (error) {
    if (process.platform !== 'linux' || !error.message.includes("Executable doesn't exist")) throw error;
    const cache = path.join(require('node:os').homedir(), '.cache/ms-playwright');
    if (!fs.existsSync(cache)) throw error;
    const executablePath = fs.readdirSync(cache)
      .filter((dir) => /^chromium_headless_shell-\d+$/.test(dir))
      .sort().reverse()
      .map((dir) => path.join(cache, dir, 'chrome-headless-shell-linux64/chrome-headless-shell'))
      .find((name) => fs.existsSync(name));
    if (!executablePath) throw error;
    return chromium.launch({ executablePath });
  }
}
(async () => {
  const br = await launch();
  try {
    const p = await br.newPage({ viewport: { width: 1440, height: 900 } });
    const err = [];
    p.on('pageerror', (e) => err.push(e.message));
    p.setDefaultTimeout(6000);
    const url = new URL('/design-concepts/coast-v8/', process.env.WP_ORIGIN || 'http://solobooking.test')
      .href;
    const click = async (s) => p.locator(s).first().click();
    const wait = async (s) => p.locator(s).first().waitFor({ state: 'visible' });
    const fresh = async (href) => p.goto(new URL(href, url).href);
    const admin = async (action) => click('[data-admin="' + action + '"]:visible');
    let checked = 0;
    for (const tab of ['pages', 'dialogs', 'feedback']) {
      await fresh('index2.html#' + tab);
      await wait('#gallery a');
      const links = await p
        .locator(tab === 'pages' ? '[data-scene]' : '#gallery a')
        .evaluateAll((els) => els.map((e) => [e.href, e.dataset.scene, e.dataset.dest]));
      assert.ok(links.length > 0);
      for (const [href, key, dest] of links) {
        assert.ok(href.startsWith(url));
        await fresh(href);
        assert.equal(await p.evaluate(() => document.body.dataset.page || 'Dashboard'), dest, href);
        const scenes = {
          loading: '.skeleton',
          error: '[data-admin=retry]',
          empty: '#alternate',
          ready: '.launch-step.now [data-admin=publish]',
          blocked: '.launch-step.now [data-admin=payment]',
          'slot-taken': '#slot-issue',
          unavailable: '#next-open',
          'save-error': '#save-problem',
          unsaved: '#save:enabled',
          success: '.pending.resolved .result',
          'publish-error': '.page-problem',
          active: '.eyebrow[data-state=active]',
          quiet: '.next h2:text("No upcoming sessions")',
          live: '.eyebrow[data-state=soon]',
        };
        if (scenes[key]) await wait(scenes[key]);
        if (key === 'no-results') assert.ok(await p.inputValue('#query'));
        if (tab === 'dialogs' || new URL(href).searchParams.has('open')) await wait('dialog[open]');
        if (key === 'default') await wait('.workspace>.columns');
        if (key === 'blank') await wait(dest === 'Settings' ? '[name=business_name]' : '.clear-view');
        assert.ok(
          (await p.locator('.studio-trail a').getAttribute('href')).endsWith(
            tab === 'pages' ? 'index2.html' : '#' + tab,
          ),
        );
        checked++;
      }
    }
    console.log(checked + ' gallery links passed');
    await fresh('index.html');
    await admin('page');
    await admin('embed');
    assert.equal(await p.inputValue('#modal .copy-band input'), '[solo-booking]');
    await admin('block');
    await wait('.block-placeholder');
    await admin('form');
    await wait('[data-admin=page]');
    assert.ok(p.url().endsWith('#booking-form'));
    console.log('Booking page, block and shortcode passed');
    const name = 'Sample Studio';
    async function book() {
      await click('#times [data-start]');
      for (const [key, value] of Object.entries({
        client: name,
        phone: '+1 202 555 0140',
        email: 'sam@example.com',
      }))
        await p.fill('#reservation [name=' + key + ']', value);
      await click('#reservation [type=submit]');
      await wait('.visit-row');
      assert.equal(await p.isVisible('#modal'), false);
    }
    await fresh('index2.html');
    await click('#start');
    await wait('.launch-step.now');
    await admin('service');
    await p.fill('#service-form [name=name]', 'Design review');
    await p.fill('#service-form [name=price]', '120');
    await click('#service-form [type=submit]');
    await wait('.launch-step.done');
    await admin('hours');
    await click('[data-do=weekdays]');
    await click('#save');
    await wait('.launch-step.now [data-admin=publish]');
    await admin('publish');
    await admin('confirm-page');
    await wait('#modal .copy-band');
    await admin('close');
    await wait('.first-link');
    await admin('appointment');
    await book();
    await click('[data-page="index.html"]');
    await wait('.workspace>.columns');
    console.log('Setup, publishing and first booking passed');
    await fresh('index.html?demo=blocked');
    await admin('payment');
    await p.locator('[name=accept_cash]').check({ force: true });
    await click('#save');
    await wait('.first-link');
    console.log('Payment recovery passed');
    await fresh('index.html?demo=ready&open=publish&state=publish-error');
    await wait('.page-problem');
    await admin('confirm-page');
    await wait('#modal .copy-band');
    await p.keyboard.press('Escape');
    await wait('.first-link');
    await fresh('settings.html?state=save-error');
    await click('#save-problem button');
    assert.ok(await p.isDisabled('#save'));
    await p.reload();
    assert.equal(await p.inputValue('[name=business_name]'), 'Bennett Studio');
    await fresh('bookings.html?state=slot-taken');
    await wait('#slot-issue');
    assert.equal(await p.inputValue('[name=client]'), 'Sam Rivera');
    await click('#times [data-start]');
    await click('#reservation [type=submit]');
    assert.equal(await p.isVisible('#modal'), false);
    await fresh('bookings.html?state=unavailable');
    await click('#next-open');
    await wait('#times [data-start]');
    console.log('Save and slot recovery passed');
    for (const name of ['index', 'services', 'bookings', 'clients', 'payments', 'settings']) {
      await fresh(name + '.html?state=error');
      await admin('retry');
      await wait('.skeleton');
      await wait('.workspace>.columns');
    }
    assert.deepEqual(err, []);
    console.log('Six retries passed');
  } finally {
    await br.close();
  }
})();
