import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

const browser = await chromium.launch({ channel: 'chrome' });
const baseURL = process.env.SITE_URL || 'http://127.0.0.1:3100';
await mkdir('review/brand', { recursive: true });
try {
  for (const [width, height] of [[1440, 900], [390, 844], [320, 568], [1892, 941], [768, 1024]]) {
    const page = await browser.newPage({ baseURL, viewport: { width, height } });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 450)); });
    const shot = name => page.screenshot({ path: 'review/brand/live-' + width + '-' + name + '.png' });
    await page.goto('/');
    await page.locator('[data-phase=hero]').waitFor();
    assert.match(await page.locator('h1').textContent(), /brands\./);
    await shot('home');
    await page.locator('header a[href="#work"]').first().evaluate(el => el.click());
    await page.locator('.work-pane[data-live]').waitFor();
    await page.waitForTimeout(820);
    await shot('work');
    if (width === 1440 || width === 390) {
      await page.evaluate(() => {
        const pane = document.querySelector('.work-pane');
        window.framesSeen = [];
        function sample() {
          const y = new DOMMatrix(getComputedStyle(pane).transform).m42;
          window.framesSeen.push([pane.dataset.project, y, scrollY / innerHeight]);
          window.sampleId = requestAnimationFrame(sample);
        }
        sample();
      });
      await page.locator('.next').click();
      await page.waitForTimeout(1300);
      const frames = await page.evaluate(() => {
        cancelAnimationFrame(window.sampleId);
        return window.framesSeen;
      });
      assert.ok(frames.some(([id, y]) => id === '0' && y < -15), 'outgoing pane rose');
      assert.ok(frames.some(([id, y]) => id === '1' && y > 15), 'incoming pane came from below');
      assert.ok(frames.filter(([,y]) => Math.abs(y) > 1).every(([, , pos]) => pos > 2.16));
      assert.deepEqual(frames.at(-1).slice(0, 2), ['1', 0]);
      await shot('korr');
      await page.evaluate(() => {
        const pane = document.querySelector('.work-pane');
        window.framesSeen = [];
        function sample() {
          window.framesSeen.push([pane.dataset.project, new DOMMatrix(getComputedStyle(pane).transform).m42]);
          window.sampleId = requestAnimationFrame(sample);
        }
        sample();
      });
      await page.locator('.prev').click();
      await page.waitForTimeout(1300);
      const back = await page.evaluate(() => {
        cancelAnimationFrame(window.sampleId);
        return window.framesSeen;
      });
      assert.ok(back.some(([id, y]) => id === '1' && y > 15), 'outgoing pane moved down');
      assert.ok(back.some(([id, y]) => id === '0' && y < -15), 'incoming pane came from above');
      assert.deepEqual(back.at(-1), ['0', 0]);
      await page.locator('.next').click();
      await page.waitForTimeout(1300);
      assert.equal(await page.locator('.work-pane').getAttribute('data-project'), '1');
    }
    assert.deepEqual(errors, []);
    console.log(width, 'passed');
    await page.close();
  }
} finally {
  await browser.close();
}
