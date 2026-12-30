import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const baseURL = process.env.SITE_URL || 'http://127.0.0.1:3100';
const width = 390, small = 724, large = 854;
const browser = await chromium.launch({channel: 'chrome'});
await mkdir('review', {recursive: true});
try {
  const page = await browser.newPage({
    baseURL, viewport:{width,height:small}, hasTouch:true, isMobile:true,deviceScaleFactor:1,
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.locator('.sculpture.ready').waitFor();
  // Browser automation resizes svh and lvh along with dvh. Hold those two
  // endpoints fixed to emulate the toolbar moving on a single physical phone.
  await page.addStyleTag({content:`
    .reel { --screen: ${small}px !important; }
    .sculpture { min-height: ${large}px; }
  `});
  if (await page.locator('.skip').isVisible()) await page.locator('.skip').click();
  await page.locator('.sculpture[data-phase=hero]').waitFor();
  const lastProject = await page.locator('.reel .marker').last().evaluate(el => el.offsetTop) / small;
  for (const [phase, progress] of [['travel',.62],['sweep',lastProject + .55]]) {
    const y = Math.round(small*progress);
    await page.evaluate(y=>window.scrollTo(0,y),y);
    await page.locator('.sculpture[data-phase='+phase+']').waitFor();
    for (const height of [small,780,large,small]) {
      await page.setViewportSize({width,height});
      await page.waitForTimeout(220);
      const dims = await page.evaluate(() => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        return {
          stage:rect('.stage').height, overlay:rect('.sculpture').bottom,
          glass:rect('.sculpture .glass').bottom,
          work:rect('#work').top+scrollY, y:scrollY,
        };
      });
      assert.equal(dims.stage,height);
      assert.equal(dims.y,y);
      assert.equal(dims.work,small*1.25);
      assert.ok(dims.overlay>=height && dims.glass>=height, JSON.stringify(dims));
      const path = 'review/viewport-'+phase+'-'+height+'.png';
      await page.screenshot({path});
      // The last few rows of both close-ups should still be warm glass.
      const {channels} = await sharp(await sharp(path)
        .extract({left:30,top:height-26,width:width-60,height:24}).png().toBuffer()).stats();
      console.log(phase,height,channels.map(channel=>Math.round(channel.mean)));
      assert.ok(channels[0].mean > channels[2].mean + 60, 'Uncovered footer in '+path);
    }
  }
  await page.evaluate(()=>scrollTo(0,0));
  await page.locator('.intro .pill').click();
  await page.waitForTimeout(310);
  await page.setViewportSize({width,height:large});
  await page.waitForFunction(()=>document.activeElement?.matches('.project-link'), null, {timeout:4000});
  assert.ok(Math.abs((await page.evaluate(()=>scrollY))-small*1.25)<1);
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
