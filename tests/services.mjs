import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

const browser = await chromium.launch({ channel: 'chrome' });
await mkdir('review', { recursive: true });
try {
  for (const [width, height, mode] of [[1440,900,'full'], [390,844,'full'], [320,640,'reduce'], [1440,900,'reduce']]) {
    const page = await browser.newPage({ baseURL: process.env.SITE_URL || 'http://127.0.0.1:3100', viewport: { width, height } });
    page.setDefaultTimeout(8000);
    await page.goto('/?motion=' + mode + '#services');
    const list = page.locator(mode === 'full' ? '.rows' : '.folio-services');
    await list.waitFor();
    await page.waitForTimeout(900);
    const entries = list.locator('details');
    assert.equal(await entries.count(), 6);
    assert.equal(await list.locator('details[open]').count(), 0);
    for (const row of await entries.all()) {
      const title = (await row.locator('summary').textContent()).slice(2);
      const url = await row.locator('a').getAttribute('href');
      assert.equal(new URL(url, page.url()).searchParams.get('need'), title);
      assert.equal(await row.locator('li').count(), 6);
    }
    await entries.nth(2).locator('summary').click();
    await page.waitForTimeout(650);
    assert.equal(await list.locator('[open]').count(), 1);
    assert.ok(await list.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await page.screenshot({ path: 'review/services-' + mode + width + '.png' });
    await entries.nth(2).locator('a').click();
    await page.locator('input[name="need"]').waitFor();
    assert.equal(await page.locator('input[name="need"]').inputValue(), 'Software & automation');
    console.log('Passed', width, mode);
    await page.goto('/?motion=' + mode);
    if (mode === 'full') {
      if (await page.locator('.skip').isVisible()) await page.locator('.skip').click();
      await page.locator('.sculpture[data-phase=hero]').waitFor();
    }
    await page.waitForTimeout(1200);
    await page.screenshot({ path: 'review/studio-hero-' + mode + width + '.png' });
    await page.close();
  }
} finally {
  await browser.close();
}
