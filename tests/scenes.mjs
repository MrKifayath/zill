import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const baseURL = process.env.SITE_URL || 'http://127.0.0.1:3100';
await mkdir('review', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height: width === 390 ? 844 : 900 },
      // Embedded previews may report reduced motion even with studio playback on.
      reducedMotion: width === 1440 ? 'reduce' : 'no-preference',
    });
    page.setDefaultTimeout(6000);
    page.on('pageerror', error => errors.push(error.message));
    const shot = name => page.screenshot({ path: 'review/scene-' + width + '-' + name + '.png' });
    async function motion(selector, label) {
      await page.waitForSelector(selector);
      await page.waitForTimeout(240);
      const active = await page.evaluate(sel => {
        const el = document.querySelector(sel);
        return el.getAnimations().map(a => [a.playState, Math.round(a.currentTime)]);
      }, selector);
      await shot(label + '-moving');
      console.log(width, label, active);
      assert.ok(active.length, 'Missing animation on ' + selector);
      if (label === 'enquire') {
        const form = page.locator('.compose');
        assert.ok(await form.evaluate(el => el.getAnimations({subtree:true}).length > 0));
      }
      const start = await page.locator(selector).first().boundingBox();
      await page.waitForTimeout(1130);
      const end = await page.locator(selector).first().boundingBox();
      if (label !== 'next') {
        // The mobile gallery starts at full width and expands vertically.
        const movement = Math.hypot(start.x-end.x,start.y-end.y,start.width-end.width,start.height-end.height);
        assert.ok(movement > 8, label + ' did not visibly move');
      }
      assert.equal(await page.locator('.scene-overlay').count(), 0);
      await shot(label);
    }
    await page.goto('/#contact');
    await page.waitForTimeout(1100);
    assert.equal(await page.locator('#contact a[href="#pricing"]').count(),0);
    await page.locator('#contact .pill').click();
    await motion('.desk .plane', 'enquire');
    await page.getByLabel('Your name').fill('Alex');
    const style = await page.locator('input:focus').evaluate(el => getComputedStyle(el).outlineStyle);
    assert.equal(style, 'none');
    await page.getByLabel('Email address').fill('alex@example.test');
    await page.getByLabel('What do you need').fill('Brand identity');
    await page.getByLabel('Tell us about your project').fill('A new identity for a coastal retreat.');
    await page.getByText('Review draft').click();
    await motion('.desk .plane', 'review');
    await page.getByText('Edit draft').click();
    await motion('.desk .plane', 'edit');
    assert.equal(await page.getByLabel('Your name').inputValue(), 'Alex');
    await page.locator('.desk-back').click();
    await motion('#contact .plane', 'return');
    assert.ok(Math.abs((await page.locator('#contact').boundingBox()).y) <= 1);
    await page.locator('#contact .pill').click();
    await page.waitForSelector('.desk');
    await page.waitForTimeout(1200);
    await page.goBack();
    await motion('#contact .plane', 'back');
    await page.goto('/#work');
    await page.waitForTimeout(1000);
    await page.locator(width === 390 ? '.preview:first-child' : '.project-link').click();
    await motion('.case > .case-art','project');
    assert.equal((await page.locator('.case-art').boundingBox()).width, width);
    await page.locator('.case > a').first().click();
    await page.waitForSelector('.gallery');
    await page.waitForTimeout(320);
    await shot('shrink');
    assert.ok(await page.locator('.scene-overlay .case-art').count());
    await page.waitForTimeout(1000);
    await page.goto('/work');
    await page.locator('.index a[href="/work/korr"]').click();
    await motion('.case > .case-art', 'index');
    await page.getByText('Next project', { exact:false }).click();
    await page.waitForURL('**/work/closexpay-invoicing');
    await motion('.case:not(.scene-copy) > .case-art', 'next');
    // The quiet layout fades in the editor without a camera move.
    await page.evaluate(() => localStorage.setItem('studio-motion','reduce'));
    await page.goto('/#contact');
    await page.waitForSelector('html[data-reduced-motion]');
    await page.locator('.folio #contact .pill').click();
    await page.waitForSelector('.desk');
    assert.equal(await page.locator('.desk .plane').evaluate(el => el.getAnimations().length),0);
    await page.waitForTimeout(400);
    assert.equal(await page.locator('.desk').evaluate(el => el.getAnimations({subtree:true}).length),0);
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
