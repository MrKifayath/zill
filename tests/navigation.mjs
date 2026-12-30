import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage({
    baseURL: process.env.SITE_URL || 'http://127.0.0.1:3100',
    viewport:{width:1440,height:900},
  });
  page.setDefaultTimeout(4500);
  await page.goto('/#home');
  await page.locator('[data-phase=hero]').waitFor({timeout:8000});
  const go = async (selector) => {
    const link = page.locator(selector);
    const hash = await link.getAttribute('href');
    const from = await page.evaluate(()=>scrollY);
    await link.click();
    await page.waitForFunction(from=>Math.abs(scrollY-from)>2,from);
    const mid = await page.locator(hash).boundingBox();
    assert.ok(Math.abs(mid.y)>8,'Skipped navigation animation to '+hash);
    await page.waitForFunction(hash=>Math.abs(document.querySelector(hash).getBoundingClientRect().top)<1,hash);
    await page.waitForTimeout(120);
    assert.ok(page.url().endsWith(hash),page.url());
    console.log('Reached',hash);
  };
  await go('nav [href="#pricing"]');
  await go('nav [href="#services"]');
  await go('a.bottom');
  const step = await page.locator('#process').evaluate(el=>(el.offsetHeight-el.firstElementChild.offsetHeight)/3);
  const check = async i => {
    await page.waitForFunction(([i,step])=>Math.abs(document.querySelector('#process').getBoundingClientRect().top+i*step)<1,[i,step]);
    await page.waitForTimeout(530);
    assert.equal(await page.locator('.build-track').getAttribute('aria-valuenow'),String(i+1));
    console.log('Settled on',i+1);
  };
  await page.mouse.move(440,380);
  for(const [delta,i] of [[.46,1],[2.7,2],[-2.6,1],[-1.6,0],[2.4,1],[.5,2],[2.5,3]]) {
    await page.mouse.wheel(0,Math.round(step*delta));
    await check(i);
  }
  await page.mouse.wheel(0,480);
  await page.waitForFunction(step=>document.querySelector('#process').getBoundingClientRect().top < -3*step-400,step);
  await go('nav [href="#work"]');
  await go('header > .logo');
  await page.setViewportSize({width:390,height:844});
  await page.locator('nav button.mobile').click();
  await go('dialog [href="#pricing"]');
  assert.equal(await page.locator('dialog').isVisible(),false);
  await page.close();

  const phone = await browser.newPage({
    baseURL: process.env.SITE_URL || 'http://127.0.0.1:3100',
    viewport: {width:390, height:844}, isMobile:true, hasTouch:true,
  });
  await phone.goto('/#process');
  await phone.locator('[data-mounted]').waitFor();
  const cdp = await phone.context().newCDPSession(phone);
  const touch = (type,y) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints:type === 'touchEnd' ? [] : [{x:185,y}],
  });
  for (const sign of [1,-1]) {
    const y = sign > 0 ? 620 : 310;
    await touch('touchStart',y);
    for (let i=1; i<=6; i++) await touch('touchMove',y-sign*44*i);
    await touch('touchEnd');
    await phone.waitForTimeout(1400);
    const offset = await phone.locator('#process').evaluate(el =>
      -el.getBoundingClientRect().top / ((el.offsetHeight-el.firstElementChild.offsetHeight)/3));
    console.log('Touch step',offset);
    assert.ok(Math.abs(offset - (sign > 0 ? 1 : 0)) < .005);
  }
} finally { await browser.close(); }
