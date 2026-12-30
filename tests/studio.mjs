import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

const browser = await chromium.launch({ channel: 'chrome' });
const baseURL = process.env.SITE_URL || 'http://127.0.0.1:3100';
await mkdir('review/studio', { recursive: true });
try {
  for (const [width, height] of [[1440, 900], [390, 844], [320, 568], [768, 1024], [1280, 720]]) {
    const page = await browser.newPage({ baseURL, viewport: { width, height }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(5000);
    await page.goto('/?motion=full#studio');
    const studio = page.locator('#studio');
    await page.locator('#studio[data-reading]').waitFor();
    await studio.locator('img').evaluate((img) => img.decode());
    await page.evaluate(() => document.fonts.ready);
    await studio.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
    const box = await studio.boundingBox();
    assert.ok(Math.abs(box.y) < 1);
    await page.screenshot({ path: 'review/studio/' + width + '.png', fullPage: false });
    const layout = await studio.evaluate((el) => {
      const title = el.querySelector('h2');
      const last = el.querySelector('.studio-links a:last-child');
      return [title.scrollWidth, title.clientWidth, last.getBoundingClientRect().bottom, el.offsetHeight];
    });
    console.log(width, layout);
    assert.ok(layout[0] <= layout[1] + 1 && layout[2] < layout[3]);
    assert.equal(await studio.locator('a').first().getAttribute('href'), '/enquire');
    if (width === 1440) {
      await studio.getByText('Pricing', { exact: false }).click();
      await page.locator('#studio:not([data-reading])').waitFor({ state: 'attached' });
      await page.locator('nav .desktop').getByText('Studio').click();
      await page.waitForURL('/?motion=full#studio');
      await page.waitForFunction(() => document.querySelector('#studio h2 span span')
        .getAnimations().some((a) => a.animationName === 'lift-line'));
      // Stop with only the top of the section and headline in view.
      await studio.evaluate((el) => scrollTo(0, el.offsetTop - innerHeight * 0.5));
      await page.waitForTimeout(1550);
      const offset = await studio.locator('h2 .reveal > span').first().evaluate((line) =>
        line.getBoundingClientRect().top - line.parentElement.getBoundingClientRect().top,
      );
      assert.ok(Math.abs(offset) < 1, 'Headline slipped behind the mask after pausing');
      await page.goto('/?motion=reduce#studio');
      await page.locator('.folio #studio').waitFor();
      assert.equal(await studio.evaluate((el) => el.getAnimations({ subtree: true }).length), 0);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
