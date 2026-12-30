import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const baseURL = process.env.SITE_URL || 'http://127.0.0.1:3100';
const browser = await chromium.launch({channel:'chrome'});
const errors = [];
await mkdir('review', {recursive:true});
try {
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({
      baseURL, viewport:{width, height: width === 1440 ? 900 : width === 390 ? 844 : 640},
      reducedMotion: width === 390 ? 'reduce' : 'no-preference',
    });
    page.setDefaultTimeout(7500);
    page.on('pageerror', e => { console.error(e.message); errors.push(e.message); });
    const shoot = name => page.screenshot({path:'review/edition-'+width+'-'+name+'.png'});
    if (width === 320) await page.addInitScript(() => {
      Object.defineProperty(document,'startViewTransition',{value:undefined});
    });
    await page.goto('/');
    await page.locator(width === 390 ? '[data-phase=fan]' : '.sculpture[data-phase=hero]').waitFor();
    const toggle = page.getByRole('button',{name:'Reduce motion'});
    if (width === 1440) {
      const origin = await toggle.boundingBox();
      await toggle.click({position:{x:10,y:16}});
      await page.waitForFunction(() => document.getAnimations().some(a => a.animationName === 'ink-spread'));
      const press = await page.evaluate(() => document.documentElement.style.getPropertyValue('--press'));
      const [x,y] = press.split(' ').map(parseFloat);
      assert.ok(Math.abs(x-origin.x-10) < 2 && Math.abs(y-origin.y-16) < 2);
      await page.waitForTimeout(150);
      await shoot('transition');
    } else await toggle.click();
    await page.waitForSelector('html[data-reduced-motion]:not([data-shifting]) .folio');
    await page.waitForFunction(()=>document.querySelector('.night-torus')?.naturalWidth === 1600);
    assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),'dark');
    await page.waitForTimeout(300);
    await shoot('hero');
    assert.ok(await page.locator('.folio figure, .night-torus').evaluateAll(images =>
      images.length >= 6 && images.every(image => parseFloat(getComputedStyle(image).borderRadius) >= 16)));
    assert.equal(await page.locator('#contact .plane').evaluate(el => getComputedStyle(el).borderRadius), '0px');
    assert.ok(await page.locator('.folio-heading').evaluate(el=>el.scrollWidth<=el.clientWidth));
    assert.equal(await page.locator('canvas,.reel,.build-frame').count(),0);
    assert.equal(await page.locator('.folio-projects a').count(),8);
    assert.equal(await page.evaluate(() => document.body.scrollWidth),width);
    await page.locator('.folio-actions .pill').click();
    await page.waitForURL('**/#work');
    const top = (await page.locator('#work').boundingBox()).y;
    assert.ok(Math.abs(top - (await page.locator('body > header').boundingBox()).height) <= 1);
    await page.mouse.wheel(0,115);
    await page.waitForTimeout(260);
    assert.equal(Math.round(top - (await page.locator('#work').boundingBox()).y),115);
    await page.locator('#casa-sole').click();
    await page.waitForURL('**/work/casa-sole');
    await page.locator('.case > a').first().click();
    await page.waitForSelector('.folio #casa-sole');
    await page.waitForTimeout(200);
    assert.ok(await page.locator('#casa-sole').evaluate(el => {
      const rect=el.getBoundingClientRect();
      return rect.top >= 0 && rect.top < innerHeight;
    }));
    await page.locator('.folio-services summary').first().click();
    assert.equal(await page.locator('.folio-services details[open]').count(),1);
    for (const i of [1,2,3,0]) {
      const button = page.locator('.method-list button').nth(i);
      await button.click();
      await page.waitForFunction(() => document.querySelector('.folio-method figure img')?.naturalWidth > 0);
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      if (i === 2) {
        await page.locator('.comparison').press('ArrowRight');
        assert.equal(await page.locator('.comparison').getAttribute('aria-valuenow'),'52');
      }
    }
    await page.locator('#process').evaluate(el => el.scrollIntoView());
    await page.waitForTimeout(410);
    await shoot('process');
    await page.locator('#pricing').evaluate(el => el.scrollIntoView());
    await page.waitForTimeout(360);
    await shoot('pricing');
    await page.locator('#contact .pill').click();
    await page.waitForSelector('.desk');
    assert.equal(await page.locator('.scene-overlay').count(),0);
    await page.locator('.desk-back').click();
    await page.waitForSelector('.folio #contact');
    await page.reload();
    await page.waitForSelector('.folio');
    await page.waitForTimeout(450);
    assert.ok((await page.locator('#contact').boundingBox()).y < page.viewportSize().height);
    await page.locator('footer a[href="#home"]').last().click();
    await page.getByRole('button',{name:'Enable motion'}).press('Enter');
    await page.waitForSelector('html[data-full-motion]:not([data-shifting]) .sculpture[data-phase=hero]');
    assert.equal(await page.evaluate(()=>localStorage.getItem('studio-motion')), 'full');
    assert.equal(await page.evaluate(()=>scrollY),0);
    console.log('Passed edition switch, navigation, artwork, reload and reverse at',width);
    await page.close();
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
