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
    const executablePath = fs
      .readdirSync(cache)
      .filter((dir) => /^chromium_headless_shell-\d+$/.test(dir))
      .sort()
      .reverse()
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
    const errors = [];
    const url = new URL('/design-concepts/coast-v8/', process.env.WP_ORIGIN || 'http://solobooking.test')
      .href;
    p.setDefaultTimeout(5000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('request', (req) => {
      if (req.method() !== 'GET' || req.url().includes('/wp-json/')) errors.push(req.url());
    });
    const click = (s) => p.locator(s).first().click();
    const wait = (s) => p.locator(s).first().waitFor({ state: 'visible' });
    const action = (a) => click('[data-act="' + a + '"]:visible');
    const visit = async (h) => {
      await p.goto(url + h);
      await wait('.app');
    };
    const overflow = async () =>
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
        false,
        p.url(),
      );
    const enter = async () => {
      for (const [key, value] of Object.entries({
        name: 'Review Client',
        email: 'client@example.org',
        phone: '555 0101',
        description: 'Only a preview',
      }))
        await p.fill('[name=' + key + ']', value);
    };
    for (const style of ['coast', 'bloom', 'tempo']) {
      for (const width of [1440, 390]) {
        await p.emulateMedia({ reducedMotion: width === 390 ? 'reduce' : 'no-preference' });
        await p.setViewportSize({ width, height: width === 390 ? 844 : 900 });
        await visit('frontend.html?style=' + style);
        await overflow();
        if (style !== 'tempo') await click('.service');
        await wait('.time');
        await overflow();
        await click('[data-act=format][data-id="24"]');
        await p.selectOption('#timezone', 'Asia/Dhaka');
        await action('later');
        await action('earlier');
        await action('slot');
        await wait('form');
        await overflow();
        await click('form .primary');
        await wait('.error');
        assert.equal(await p.locator('input[aria-invalid]').count(), 3);
        await enter();
        await click('form .back');
        await action('slot');
        assert.equal(await p.inputValue('[name=email]'), 'client@example.org');
        await click('input[value=stripe]');
        assert.ok((await p.locator('.bill').textContent()).includes('$30 now'));
        await click('form .primary');
        await wait('.sample-card');
        await action('pay');
        await wait('.finish');
        await overflow();
        const downloaded = p.waitForEvent('download');
        await action('download');
        const file = await downloaded;
        assert.match(fs.readFileSync(await file.path(), 'utf8'), /BEGIN:VEVENT/);
        await action('restart');
        if (style === 'tempo') await action('services');
        await click('.service[data-id="2"]');
        await action('slot');
        assert.equal(await p.locator('fieldset').count(), 0);
        await enter();
        await click('form .primary');
        await wait('.finish');
        console.log(style, width, 'booking, free service and calendar passed');
      }
    }
    await p.setViewportSize({ width: 1366, height: 768 });
    await visit('frontend.html?scene=manage');
    await action('cancel');
    await action('keep');
    await action('cancel');
    await action('confirm-cancel');
    assert.match(await p.locator('h2').innerText(), /cancelled/);
    await visit('frontend.html?scene=conflict');
    await wait('.info');
    await action('slot');
    assert.equal(await p.inputValue('[name=name]'), 'Sam Rivera');
    await click('[data-design=bloom]');
    assert.equal(await p.inputValue('[name=name]'), 'Sam Rivera');
    await click('[data-design=tempo]');
    await click('form .primary');
    await wait('.finish');
    await visit('frontend.html?scene=declined');
    await wait('.info');
    await action('pay');
    await wait('.finish');
    await visit('frontend.html?scene=error');
    await action('restart');
    await wait('.service');
    await visit('frontend.html?scene=blocked');
    await wait('.message');
    await action('services');
    await click('.service[data-id="2"]');
    await wait('.time');
    await visit('frontend.html?scene=unavailable');
    await wait('.message');
    await visit('frontend.html?scene=single');
    await wait('.time');
    await visit('frontend.html?scene=empty');
    await wait('.message');
    await visit('frontend.html?scene=loading');
    await wait('.skeleton');
    await action('restart');
    await wait('.service');
    const visual = () =>
      p
        .locator('.service')
        .first()
        .evaluate((btn) =>
          [btn, btn.querySelector('b')].map((node) => {
            let css = getComputedStyle(node);
            return [
              'font',
              'lineHeight',
              'textTransform',
              'color',
              'letterSpacing',
              'padding',
              'border',
              'width',
              'height',
              'background',
            ].map((prop) => css[prop]);
          }),
        );
    await p.evaluate(() => document.fonts.ready);
    const baseline = await visual();
    await click('#width');
    await click('#stress');
    assert.deepEqual(await visual(), baseline);
    for (const size of ['phone', 'post', 'wide']) {
      if (await p.isHidden('#sizes')) await click('#width');
      await click('[data-size=' + size + ']');
      await overflow();
    }
    console.log('Theme isolation, form switching, visitor states and cancellation passed');
    await p.goto(url + 'settings.html#booking-form');
    await click('[data-form-design=bloom]');
    await click('#save');
    await p.reload();
    await wait('[data-form-design=bloom][aria-pressed=true]');
    await visit('booking.html');
    await wait('.bloom');
    assert.equal(await p.locator('.review').count(), 0);
    await p.goto(url + 'settings.html#booking-form');
    await click('[data-form-design=tempo]');
    await click('[data-do=discard]');
    await click('#restore');
    await wait('[data-form-design=bloom][aria-pressed=true]');
    assert.deepEqual(errors, []);
    console.log('Owner style selection, saving and discard passed');
  } finally {
    await br.close();
  }
})();
