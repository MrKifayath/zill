import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome' });
const baseURL = process.env.SITE_URL || 'http://127.0.0.1:3100';
try {
  for (const [width, height, touch] of [[1440, 900, false], [390, 844, true], [834, 1112, true]]) {
    const page = await browser.newPage({
      baseURL, viewport: { width, height }, isMobile: touch, hasTouch: touch,
    });
    await page.goto('/#casa-sole');
    await page.locator('[data-mounted]').waitFor();
    const cdp = await page.context().newCDPSession(page);
    const point = (type, y) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' ? [] : [{ x: width / 2, y }],
    });
    async function swipe(distance) {
      await point('touchStart', height * 0.8);
      for (let i = 1; i <= 6; i++) await point('touchMove', height * 0.8 - distance * i / 6);
      await point('touchEnd');
    }
    await page.mouse.move(width / 2, height / 2);
    for (const strong of [false, true]) {
      if (strong) {
        await page.goto('/?motion=full#casa-sole');
        await page.locator('[data-mounted]').waitFor();
      }
      await page.waitForTimeout(300);
      assert.ok(Math.abs((await page.locator('#casa-sole').boundingBox()).y) < 1);
      await page.evaluate(() => {
        function sample() {
          framesSeen.push([document.querySelector('#services').getBoundingClientRect().top,
            document.querySelector('.sculpture').dataset.phase]);
          window.id = requestAnimationFrame(sample);
        }
        const framesSeen = [];
        window.samples = framesSeen;
        sample();
      });
      if (touch) await swipe(strong ? height * 0.65 : 78);
      else if (strong) {
        for (const delta of [1800, 450, 200, 100, 50]) await page.mouse.wheel(0, delta);
      } else await page.mouse.wheel(0, 100);
      await page.waitForFunction(() => Math.abs(document.querySelector('#services').getBoundingClientRect().top) < 1,
        null, { timeout: 5000 });
      await page.waitForTimeout(250);
      const samples = await page.evaluate(() => {
        cancelAnimationFrame(window.id);
        return window.samples;
      });
      assert.ok(samples.every(([y]) => y > -1), 'skipped Services');
      assert.ok(samples.filter(([, phase]) => phase === 'sweep').length >= 6, 'skipped wipe');
      if (touch) await swipe(140);
      else {
        // A nudge under the 96px threshold should move, then settle back.
        await page.mouse.wheel(0, 90);
        await page.waitForFunction(() => document.querySelector('#services').getBoundingClientRect().top < -5);
        await page.waitForFunction(() => Math.abs(document.querySelector('#services').getBoundingClientRect().top) < 1);
        await page.mouse.wheel(0, 120);
      }
      await page.waitForFunction(() => document.querySelector('#services').getBoundingClientRect().top < -45,
        null, { timeout: 2500 });
      console.log(width, strong ? 'strong' : 'short', 'landed and released');
    }
    await page.close();
  }
} finally {
  await browser.close();
}
