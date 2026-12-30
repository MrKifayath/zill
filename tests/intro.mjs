import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome' });
const baseURL = process.env.SITE_URL || 'http://127.0.0.1:3100';
try {
  const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = function () {
      if (this.src.endsWith('/forma-hero.webp')) window.decodeStart = performance.now();
      return decode.call(this);
    };
  });
  const { promise, resolve } = Promise.withResolvers();
  let waiting = false;
  await page.route('**/art/forma-hero.webp', async route => {
    waiting = true;
    await promise;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.locator('[data-phase=radial]').waitFor({ timeout: 4000 });
  assert.ok(waiting);
  // The blocked image should never keep the wave or page from appearing.
  await page.locator('[data-phase=fan]').waitFor({ timeout: 1700 });
  // Cold GPU startup can consume some or all of the image wait budget
  // before the first rendered dial. Measure from decode, not first paint.
  assert.ok(await page.evaluate(() => performance.now() - window.decodeStart >= 850));
  await page.locator('[data-phase=hero]').waitFor({ timeout: 3700 });
  assert.equal(await page.locator('.preview img').first().evaluate(el => el.complete), false);
  resolve();
  await page.locator('.preview img').first().evaluate(el => el.decode());
  await page.locator('.replay').click();
  await page.locator('[data-phase=fan]').waitFor({ timeout: 1300 });
  await page.keyboard.press('Escape');
  await page.locator('[data-phase=hero]').waitFor({ timeout: 1000 });
  assert.deepEqual(errors, []);
  console.log('Passed delayed image, bounded wait, replay and skip.');
} finally {
  await browser.close();
}
