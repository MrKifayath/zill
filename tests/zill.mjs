import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const origin = process.env.BASE_URL || process.env.SITE_URL || 'http://127.0.0.1:3138';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  page.setDefaultTimeout(12000);
  const jump = (id) =>
    page.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: 'instant' }), id);
  const click = (selector) => page.locator(selector).click();
  await page.goto(origin);
  await page.locator('.zHero canvas[data-ready]').waitFor();
  const waitForHold = (pressed) =>
    page.waitForFunction((pressed) => {
      const amount = Number(document.querySelector('.zHero').style.getPropertyValue('--press'));
      return pressed ? amount > 0.95 : amount < 0.01;
    }, pressed);
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.zHold')).opacity === '1');
  await page.locator('.zHold').focus();
  await page.keyboard.down('Space');
  await waitForHold(true);
  await page.keyboard.up('Space');
  await waitForHold(false);
  assert.equal(await page.evaluate(() => scrollY), 0);
  await click('.zBar .zMark');
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.zHold')).opacity === '0');
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.zHold')).opacity === '1');
  console.log('Keyboard hold, release and wordmark replay passed.');
  const distance = await page.locator('#work').evaluate((el) => el.offsetTop);
  const scroll = (amount) =>
    page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), distance * amount);
  await scroll(0.26);
  await page.waitForTimeout(550);
  assert(Math.abs((await page.evaluate(() => scrollY)) - distance * 0.26) < 2);
  await scroll(0.39);
  await page.waitForFunction((y) => scrollY === y, distance);
  await page.waitForTimeout(350);
  await jump('home');
  await page.waitForTimeout(600);
  await click('.zBase a');
  await page.locator('#work:not([inert]) canvas[data-ready]').waitFor();
  await page.waitForFunction(
    () => Math.abs(document.getElementById('work').getBoundingClientRect().top) < 2,
  );
  const visibleCards = () =>
    page.locator('[data-slot]').evaluateAll((nodes) =>
      nodes.map((n) => {
        const r = n.getBoundingClientRect();
        return Math.max(0, Math.min(innerWidth, r.right) - Math.max(0, r.left)) / r.width;
      }),
    );
  // The section reaches its scroll position before its controls settle.
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector('.zControls')).opacity === '1',
  );
  const wide = await visibleCards();
  assert.equal(wide.filter((r) => r === 1).length, 3);
  assert.equal(wide.filter((r) => r > 0.15 && r < 0.4).length, 2);
  await click('[data-step="1"]');
  await page.locator('.zTitle[href="/work/crumb-and-co"]').waitFor();
  await page.keyboard.press('ArrowLeft');
  await page.locator('.zTitle[href="/work/casa-sole"]').waitFor();
  const card = await page.locator('[data-slot="0"]').boundingBox();
  const x = card.x + card.width / 2;
  const y = card.y + card.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 275, y, { steps: 9 });
  await page.mouse.up();
  await page.locator('.zTitle[href="/work/crumb-and-co"]').waitFor();
  await click('[aria-controls="workLinks"]');
  assert.equal(await page.locator('#workLinks .zList a').count(), 8);
  assert.equal(await page.locator('.zDock').getAttribute('data-concept'), 'sheet');
  assert.equal(await page.locator('#workLinks .zThumb:visible').count(), 8);
  const hold = await page.locator('.zHold').boundingBox();
  assert(Math.abs(hold.x + hold.width / 2 - 640) < 1);
  await click('[aria-controls="servicesLinks"]');
  assert.equal(await page.locator('#servicesLinks .zList a').count(), 6);
  assert.equal(await page.locator('#servicesLinks .zMenuHead a').getAttribute('href'), '/services');
  assert.equal(
    await page.locator('#servicesLinks .zList a').nth(1).getAttribute('href'),
    '/services/websites',
  );
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('[aria-controls="workLinks"]').getAttribute('aria-expanded'), 'false');
  assert.equal(
    await page.locator('[aria-controls="servicesLinks"]').getAttribute('aria-expanded'),
    'false',
  );
  const serviceTop = await page
    .locator('#services')
    .evaluate((el) => el.getBoundingClientRect().top + scrollY);
  const moveTo = (top) => page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), top);
  await moveTo(serviceTop - 410);
  await page.waitForTimeout(390);
  assert(Math.abs((await page.evaluate(() => scrollY)) - (serviceTop - 410)) < 2);
  await moveTo(serviceTop - 400);
  await page.waitForFunction((top) => Math.abs(scrollY - top) < 2, serviceTop);
  await moveTo(serviceTop - 290);
  await page.waitForTimeout(350);
  assert(Math.abs((await page.evaluate(() => scrollY)) - (serviceTop - 290)) < 2);
  await jump('services');
  const services = page.locator('.zService>button');
  const tops = await services.evaluateAll((list) => list.map((el) => el.getBoundingClientRect().top));
  assert.equal(tops.length, 6);
  assert.deepEqual(tops, [tops[0], tops[0], tops[0], tops[0], tops[4], tops[4]]);
  assert(tops[4] > tops[0]);
  await services.nth(4).click();
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await page.locator('.zService[data-expanded=true] .zScope a').waitFor();
  assert.match(await page.locator('.zService[data-expanded=true] button').innerText(), /Software/);
  await page.keyboard.press('Escape');
  await click('.zTalk');
  await page.locator('.zBrief[open][data-phase="open"]').waitFor();
  assert.equal(await page.locator('.zBrief select').inputValue(), '');
  await page.keyboard.press('Escape');
  await page.locator('.zBrief').waitFor({ state: 'hidden' });
  const studio = page.locator('#studio');
  await studio.evaluate((el) =>
    scrollBy({ top: el.getBoundingClientRect().top - innerHeight * 0.53, behavior: 'instant' }),
  );
  await page.waitForFunction(() => {
    const style = document.getElementById('studio').style;
    const split = Number(style.getPropertyValue('--split'));
    return (
      split > 0 &&
      split < 1 &&
      document.querySelector('.zStudioPage').getBoundingClientRect().top < innerHeight * 0.15
    );
  });
  const studioTop = await studio.evaluate((el) => el.getBoundingClientRect().top + scrollY);
  await moveTo(studioTop - 400);
  await page.waitForFunction((top) => Math.abs(scrollY - top) < 2, studioTop);
  await page.waitForFunction(
    () => Number(document.getElementById('studio').style.getPropertyValue('--last')) === 1,
  );
  // Return across the shared edge, then send a wheel burst longer than one screen.
  await moveTo(studioTop - 415);
  await page.waitForFunction((top) => Math.abs(scrollY - top) < 2, serviceTop);
  await page.waitForTimeout(250);
  await page.mouse.move(520, 380);
  for (const delta of [138, 146, 155, 165, 148, 96, 68, 46, 23, 11]) await page.mouse.wheel(0, delta);
  await page.waitForFunction((top) => Math.abs(scrollY - top) < 2, studioTop);
  await page.waitForTimeout(280);
  assert(Math.abs((await page.evaluate(() => scrollY)) - studioTop) < 2);
  await click('.zNote .zProject');
  const ink = page.locator('.zInk');
  assert.deepEqual(
    await ink.evaluate((el) => [el.offsetWidth === innerWidth, el.offsetHeight === innerHeight]),
    [true, true],
  );
  await page.locator('.zBrief[data-phase="open"]').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.zBrief').waitFor({ state: 'hidden' });
  assert(await page.locator('.zNote .zProject').evaluate((el) => document.activeElement === el));
  for (const step of ['Design', 'Develop', 'Launch', 'Discover']) {
    await click('#process');
    assert.equal(await page.locator('#process strong').innerText(), step);
  }
  const contactTop = await page
    .locator('#contact')
    .evaluate((el) => el.getBoundingClientRect().top + scrollY);
  await moveTo(contactTop - 500);
  await page.waitForFunction(() => {
    const sheet = document.querySelector('.zStudioPage');
    const under = document.querySelector('.zContactPage');
    return (
      sheet.getBoundingClientRect().width < innerWidth * 0.85 &&
      getComputedStyle(sheet).clipPath.includes('round') &&
      Math.abs(under.getBoundingClientRect().top) < 1
    );
  });
  await jump('contact');
  await page.locator('#contact canvas[data-ready]').waitFor();
  await click('#contact button');
  await page.locator('html[data-reduced-motion]').waitFor();
  await jump('home');
  assert.equal(await page.locator('#home').evaluate((el) => el.offsetHeight), 800);
  console.log('Desktop controls, shaders and reduced motion passed.');

  await page.setViewportSize({ width: 390, height: 844 });
  await jump('studio');
  assert((await page.locator('.zBoard').boundingBox()).x > 10);
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390);
  await click('[aria-controls="workLinks"]');
  await click('#workLinks a[href="#work"]');
  await page.waitForFunction(() => location.hash === '#work');
  await page.waitForTimeout(300);
  const phone = await visibleCards();
  assert.equal(phone.filter((r) => r === 1).length, 1);
  assert.equal(phone.filter((r) => r > 0.37 && r < 0.63).length, 2);
  await jump('services');
  await services.nth(1).click();
  await click('.zService[data-expanded=true] .zProject');
  await page.locator('.zCompose').waitFor();
  assert.equal(await page.locator('select').inputValue(), 'Websites & e-commerce');
  await page.fill('[name=name]', 'Test');
  await page.fill('[name=email]', 'test@example.com');
  await page.fill('[name=brief]', 'Local preview only');
  await click('.zCompose [type=submit]');
  await page.locator('.zSummary').waitFor();
  assert.match(await page.locator('.letter').innerText(), /Local preview only/);
  await click('.zSummary .line');
  await page.locator('.zCompose:not([inert])').waitFor();
  await click('.zBriefHead button');
  await page.locator('.zBrief').waitFor({ state: 'hidden' });
  await click('[aria-controls="workLinks"]');
  await click('#workLinks a[href="/work"]');
  const cases = page.locator('.index a[href^="/work/"]');
  await cases.first().waitFor();
  assert.equal(await cases.count(), 8);
  for (const path of await cases.evaluateAll((nodes) => nodes.map((n) => n.href))) {
    const response = await page.request.get(path);
    assert.equal(response.status(), 200, path);
  }
  await page.locator('.index a[href="/work/casa-sole"]').click();
  await page.locator('#study').waitFor({ state: 'attached' });
  assert.deepEqual(errors, []);
  console.log('Phone menu, service selection, local draft and all eight project routes passed.');
} finally {
  await browser.close();
}
