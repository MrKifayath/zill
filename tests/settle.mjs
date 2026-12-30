import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage({
    baseURL: process.env.SITE_URL || 'http://127.0.0.1:3100',
    viewport:{width:1440,height:900},
  });
  await page.goto('/#services');
  await page.locator('[data-mounted]').waitFor();
  await page.mouse.move(755, 465);
  const wheel = async delta => {
    await page.mouse.wheel(0,delta);
    await page.waitForTimeout(1250);
  };
  for (const id of ['services','studio','pricing']) {
    const section = page.locator('#'+id);
    const move = async y => {
      await section.evaluate((el,y)=>scrollBy(0,el.getBoundingClientRect().top-y),y);
      await page.waitForTimeout(300);
    };
    const check = async y => {
      const pos = (await section.boundingBox()).y;
      assert.ok(Math.abs(pos-y)<1.2, id+' expected '+y+' got '+pos);
    };
    await move(480);
    await wheel(290);
    await check(0);
    await wheel(85);
    await check(-85);
    await move(-480);
    await wheel(-280);
    await check(0);
    await wheel(-85);
    await check(85);
    await move(480);
    await wheel(565);
    await check(0);
    await move(480);
    await wheel(930);
    await check(-450);
    await move(480);
    await page.mouse.wheel(0,290);
    await page.waitForTimeout(230);
    await page.mouse.wheel(0,680);
    await page.waitForTimeout(1100);
    assert.ok((await section.boundingBox()).y < -200);
    console.log(id,'settles, releases and allows uninterrupted scrolling');
  }
} finally { await browser.close(); }
