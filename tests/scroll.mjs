import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome' });
const baseURL = process.env.SITE_URL || 'http://127.0.0.1:3100';
const results = [];
try {
  const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.locator('[data-phase=fan]').waitFor();
  await page.mouse.move(345, 710);
  await page.mouse.wheel(0, 120);
  await page.locator('[data-phase=travel]').waitFor();
  await page.waitForFunction(() => !document.body.dataset.opening && scrollY === 120);

  async function seek(y) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(330);
  }
  // Sample the scene itself, not just the scroll offset. A single wheel
  // notch should produce a sequence of different, monotone rendered poses.
  async function trace(zone, at, delta, landing = Math.round(900 * at) + delta) {
    const y = Math.round(900 * at);
    await seek(y);
    await page.evaluate((zone) => {
      const preview = document.querySelector('.preview');
      const sculpture = document.querySelector('.sculpture');
      const media = document.querySelector('.media');
      const studio = document.querySelector('#studio');
      const value = () => {
        switch (zone) {
          case 'camera':
            return parseFloat(media.style.clipPath.split('(')[1]);
          case 'sweep':
            return parseFloat(sculpture.style.clipPath.split('(')[1]);
          case 'studio':
            return studio.getBoundingClientRect().top;
          default:
            return preview.style.display === 'none' ? 29 : parseFloat(preview.style.width);
        }
      };
      window.samples = [];
      function sample(t) {
        window.samples.push([t, scrollY, value()]);
        window.sampling = requestAnimationFrame(sample);
      }
      window.sampling = requestAnimationFrame(sample);
    }, zone);
    await page.waitForTimeout(70);
    await page.mouse.wheel(0, delta);
    await page.waitForFunction((target) => Math.abs(scrollY - target) < 0.51, landing, {
      timeout: 4000,
    });
    await page.waitForTimeout(185);
    const samples = await page.evaluate(() => {
      cancelAnimationFrame(window.sampling);
      return window.samples;
    });
    const start = samples[0][2],
      end = samples.at(-1)[2];
    const progress = samples.map((row) => (row[2] - start) / (end - start));
    const steps = progress.slice(1).map((v, i) => v - progress[i]);
    assert.ok(
      steps.every((d) => d >= -0.0001),
      zone + ' reversed without input',
    );
    assert.ok(steps.filter((d) => d > 0.00001).length >= 6, zone + ' jumped instead of interpolating');
    assert.ok(Math.max(...steps) < 0.5, zone + ' moved half the distance in a single frame');
    assert.equal(await page.evaluate(() => scrollY), landing);
    results.push({
      zone,
      delta,
      frames: steps.filter((d) => d > 0.00001).length,
      largestStepPercent: Math.round(Math.max(...steps) * 100),
    });
  }

  await trace('camera', 0.415, 120);
  // Focus follows the camera in either direction, independently of the
  // speed of the wheel. Only the foreground glass should be defocused.
  async function focusAt(progress) {
    await seek(Math.round(900 * progress));
    const filters = await page.evaluate(() =>
      ['.glass', '.cpu', '.preview img', 'header'].map(
        (selector) => getComputedStyle(document.querySelector(selector)).filter,
      ),
    );
    assert.equal(filters[0], filters[1]);
    assert.deepEqual(filters.slice(2), ['none', 'none']);
    return filters[0] === 'none' ? 0 : parseFloat(filters[0].slice(5));
  }
  assert.equal(await focusAt(.48), 0);
  const halfway = await focusAt(.61);
  assert.ok(halfway > 0 && (await focusAt(.69)) > halfway);
  assert.equal(await focusAt(.61), halfway);
  assert.equal(await focusAt(0), 0);
  await seek(1125);
  await page.mouse.wheel(0, 120);
  await page.waitForFunction(() => scrollY > 1140);
  await page.waitForFunction(() => scrollY === 1125);
  await trace('gallery', 1.25, 240, 2025);
  await trace('burst', 1.25, 486, 2025);
  await trace('reverse', 2.25, -486, 1125);
  const lastProject = await page.locator('.reel .marker').last().evaluate(el => el.offsetTop / innerHeight);
  await trace('sweep', lastProject + .552, 120);
  const studioStart = await page.locator('#studio').evaluate((el) => el.offsetTop / innerHeight);
  await trace('studio', studioStart - 0.54, 120);
  console.table(results);

  await seek(1125);
  await page.mouse.wheel(0, 620);
  await page.waitForFunction(() => scrollY > 1460);
  await page.mouse.wheel(0, -260);
  const atTurn = await page.evaluate(() => scrollY);
  await page.waitForTimeout(240);
  assert.ok((await page.evaluate(() => scrollY)) < atTurn - 75);
  await page.mouse.wheel(0, 350);
  await page.locator('header nav').getByText('Let’s talk').click();
  await page.waitForTimeout(800);
  assert.ok(Math.abs((await page.locator('#contact').boundingBox()).y) < 1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?motion=reduce#work');
  await page.waitForTimeout(180);
  const before = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 120);
  await page.waitForTimeout(175);
  assert.equal(await page.evaluate(() => scrollY), before + 120);
  assert.deepEqual(errors, []);

  const mobile = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  await mobile.goto('/#work');
  await mobile.locator('.gallery').waitFor();
  const cdp = await mobile.context().newCDPSession(mobile);
  const point = (type, y) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: 185, y }],
    });
  const start = await mobile.evaluate(() => scrollY);
  await point('touchStart', 440);
  for (let i = 1; i <= 14; i++) await point('touchMove', 440 - 14 * i);
  assert.ok((await mobile.evaluate(() => scrollY)) > start + 80);
  await point('touchEnd');
  console.log(
    'Passed early scroll, wheel interpolation, reversal, anchor interruption, reduced motion and touch.',
  );
} finally {
  await browser.close();
}
