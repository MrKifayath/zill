import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome' });
const baseURL = process.env.SITE_URL || 'http://127.0.0.1:3100';
try {
  for (const [width, height] of [[390, 844], [834, 1112]]) {
    const page = await browser.newPage({
      baseURL, viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2,
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/');
    await page.locator('[data-mounted]').waitFor();
    await page.locator('.sculpture[data-phase=hero]').waitFor();
    const cdp = await page.context().newCDPSession(page);
    const point = (type, y) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' ? [] : [{ x: width / 2, y }],
    });
    async function swipe(distance, steps, hold = 0) {
      const start = height * (distance > 0 ? 0.8 : 0.2);
      await point('touchStart', start);
      for (let i = 1; i <= steps; i++) await point('touchMove', start - distance * i / steps);
      if (hold) await page.waitForTimeout(hold);
      await point('touchEnd');
    }
    const at = y => page.waitForFunction(y => Math.abs(scrollY - y) < 1, y, { timeout: 3500 });
    const first = height * 1.25;
    // A deliberate stop before the rim remains inspectable.
    await swipe(height * 0.66, 16, 160);
    await page.waitForTimeout(550);
    await at(height * 0.66);
    await swipe(height * 0.08, 5, 160);
    await at(first);
    assert.equal(await page.locator('.info h2').innerText(), 'Forma 75');
    await page.waitForFunction(() => document.querySelector('.preview[href="/work/korr"] img').complete);
    await page.waitForTimeout(450);
    for (const [distance, index] of [[72, 1], [110, 2], [-78, 1], [-height * 0.7, 0]]) {
      await page.evaluate(() => {
        window.samples = [];
        function sample(t) {
          window.samples.push([t, scrollY]);
          window.frame = requestAnimationFrame(sample);
        }
        window.frame = requestAnimationFrame(sample);
      });
      await swipe(distance, Math.abs(distance) > 200 ? 14 : 4);
      const target = first + index * height;
      await at(target);
      await page.waitForTimeout(100);
      const samples = await page.evaluate(() => {
        cancelAnimationFrame(window.frame);
        return window.samples;
      });
      const steps = samples.slice(1).map(([, y], i) => (y - samples[i][1]) * Math.sign(distance));
      assert.ok(steps.every(step => step >= 0 && step < height * 0.25), 'jump or reversal');
      assert.ok(steps.filter(step => step > 0).length >= 8, 'too few frames');
      assert.ok(Math.abs(samples.at(-1)[1] - target) < 1, 'overshot project');
      console.log(width, distance, 'px swipe to', index, steps.filter(step => step > 0).length, 'frames');
    }
    await swipe(-165, 8, 150);
    assert.ok(await page.evaluate(y => scrollY < y - 90, first), 'cannot leave Forma');

    // Start below Build and keep the native fling moving across the sticky frame.
    const end = await page.evaluate(() => {
      const end = document.querySelector('#process').offsetTop +
        document.querySelector('#process').offsetHeight - document.querySelector('.build-frame').offsetHeight;
      scrollTo(0, end + 350);
      return end;
    });
    await page.waitForTimeout(450);
    await page.evaluate(() => {
      window.positions = [];
      window.addEventListener('scroll', () => positions.push(scrollY), { passive: true });
    });
    await swipe(-height * 0.65, 6);
    await page.waitForTimeout(1700);
    const positions = await page.evaluate(() => window.positions);
    assert.ok(Math.min(...positions) < end - 100, 'did not enter Build');
    assert.ok(positions.every((y, i) => !i || y <= positions[i - 1] + 1), 'Build pulled back');
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
