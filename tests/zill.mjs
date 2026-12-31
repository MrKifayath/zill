import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const origin = process.env.BASE_URL || process.env.SITE_URL || 'http://127.0.0.1:3138';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  const assets = new Set();
  page.on('request', (request) => assets.add(new URL(request.url()).pathname));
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
  assert(assets.has('/zill/media/field.webp'));
  assert.equal(await page.locator('canvas[data-ready]').count(), 1);
  assert.deepEqual(
    [...assets].filter((file) => /(?:gallery|reed)\.glsl$|(?:-small|studio|discover)\.webp$/.test(file)),
    [],
  );
  assert(assets.has('/zill/media/atelier.webp') && assets.has('/zill/media/process.webp'));
  assert(assets.has('/zill/media/forma-75-card.webp'));
  assert.equal([...assets].filter((file) => file.endsWith('-card.webp')).length, 5);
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
  assert(assets.has('/zill/media/spin-cycle-card.webp'));
  assert(!assets.has('/art/spin-cycle/jacket.webp'));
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
  async function checkProjectLink() {
    const button = await page.locator('.zView').boundingBox();
    const card = await page.locator('[data-slot][aria-current=true]').boundingBox();
    assert(Math.abs(button.x + button.width / 2 - page.viewportSize().width / 2) < 1);
    assert(button.y > card.y + card.height);
  }
  await checkProjectLink();
  await page.locator('.zTitle[href="/work/forma-75"]').waitFor();
  assert.equal(wide.filter((r) => r === 1).length, 3);
  assert.equal(wide.filter((r) => r > 0.15 && r < 0.4).length, 2);
  await click('[data-step="1"]');
  await page.locator('.zTitle[href="/work/casa-sole"]').waitFor();
  await page.keyboard.press('ArrowLeft');
  await page.locator('.zTitle[href="/work/forma-75"]').waitFor();
  const card = await page.locator('[data-slot="0"]').boundingBox();
  const x = card.x + card.width / 2;
  const y = card.y + card.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 275, y, { steps: 9 });
  await page.mouse.up();
  await page.locator('.zTitle[href="/work/casa-sole"]').waitFor();
  await click('[aria-controls="workLinks"]');
  assert.equal(await page.locator('#workLinks .zList a').count(), 8);
  assert.equal(await page.locator('.zDock').getAttribute('data-concept'), 'sheet');
  assert.equal(await page.locator('#workLinks .zThumb:visible').count(), 8);
  // During the opening the bar must never clip the bottom row's captions.
  const gaps = await page.locator('#workLinks').evaluate(async (panel) => {
    const last = panel.querySelector('.zList a:last-child');
    const bar = panel.closest('.zBar');
    const samples = [];
    const start = performance.now();
    do {
      await new Promise(requestAnimationFrame);
      samples.push(bar.getBoundingClientRect().top - last.getBoundingClientRect().bottom);
    } while (performance.now() - start < 675);
    return samples;
  });
  assert(Math.min(...gaps) >= 0, 'Work captions slipped behind the bar');
  const hold = await page.locator('.zHold').boundingBox();
  assert(Math.abs(hold.x + hold.width / 2 - 640) < 1);
  await click('[aria-controls="servicesLinks"]');
  assert.equal(await page.locator('#servicesLinks .zList a').count(), 6);
  assert.equal(await page.locator('#servicesLinks .zMenuHead a').getAttribute('href'), '#services');
  assert.equal(
    await page.locator('#servicesLinks .zList a').nth(1).getAttribute('href'),
    '#services/websites',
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
  // Coarse wheel input should span several frames and never expose Home above Work.
  await page.mouse.move(80, 380);
  await page.evaluate(() => {
    window.trace = [];
    function sample() {
      const rail = document.querySelector('.zRail').getBoundingClientRect();
      window.trace.push([scrollY, rail.top]);
      if (window.trace.length < 120) requestAnimationFrame(sample);
    }
    sample();
  });
  await page.mouse.wheel(0, 140);
  await page.waitForFunction((top) => Math.abs(scrollY - top) < 1, distance + 140);
  await page.mouse.wheel(0, -140);
  await page.waitForFunction((top) => Math.abs(scrollY - top) < 1, distance);
  const trace = await page.evaluate(() => window.trace);
  assert(new Set(trace.map(([y]) => y)).size > 4, 'Wheel step jumped in a single frame');
  assert(
    trace.every(([, top]) => top < 1),
    'Work exposed the hero',
  );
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
  await page.locator('.zService[data-expanded=true] .zScope a.zProject').waitFor();
  assert.match(await page.locator('.zService[data-expanded=true] button').innerText(), /Software/);
  await page.keyboard.press('Escape');
  await click('.zTalk');
  await page.locator('.zBrief[open][data-phase="open"]').waitFor();
  assert.equal(await page.locator('.zBrief select').inputValue(), '');
  await click('.zPick button');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('.zBrief select').inputValue(), 'Websites & e-commerce');
  await click('.zPick button');
  await page.keyboard.press('Escape');
  await page.locator('.zBrief[open] .zOptions[inert]').waitFor({ state: 'attached' });
  await page.keyboard.press('Escape');
  await page.locator('.zBrief').waitFor({ state: 'hidden' });
  const studio = page.locator('#studio');
  await studio.evaluate((el) =>
    scrollBy({ top: el.getBoundingClientRect().top - innerHeight * 0.61, behavior: 'instant' }),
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
  await page.waitForTimeout(330);
  assert(Math.abs((await page.evaluate(() => scrollY)) - (studioTop - 488)) < 2);
  await moveTo(studioTop - 480);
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
  const frames = new Set();
  for (const step of ['Design', 'Develop', 'Launch', 'Discover']) {
    await click('#process');
    assert.equal(await page.locator('#process strong').innerText(), step);
    frames.add(
      await page
        .locator('#process .zFrame')
        .last()
        .evaluate((el) => getComputedStyle(el, '::before').backgroundPosition),
    );
  }
  assert.equal(frames.size, 4);
  assert(assets.has('/zill/media/atelier.webp') && assets.has('/zill/media/process.webp'));
  const contactTop = await page
    .locator('#contact')
    .evaluate((el) => el.getBoundingClientRect().top + scrollY);
  await moveTo(contactTop - 568);
  await page.waitForFunction(() => {
    const sheet = document.querySelector('.zStudioPage');
    const under = document.querySelector('.zContactPage');
    return (
      sheet.getBoundingClientRect().width > innerWidth * 0.91 &&
      sheet.getBoundingClientRect().width < innerWidth * 0.95 &&
      getComputedStyle(sheet).clipPath.includes('round') &&
      Math.abs(under.getBoundingClientRect().top) < 1
    );
  });
  await page.waitForTimeout(330);
  assert(Math.abs((await page.evaluate(() => scrollY)) - (contactTop - 568)) < 2);
  await moveTo(contactTop - 560);
  await page.waitForFunction((top) => Math.abs(scrollY - top) < 2, contactTop);
  assert((await page.locator('.zStudioPage').boundingBox()).width > 1280 * 0.81);
  await page.locator('#contact canvas[data-ready]').waitFor();
  // Very large wheel deltas must still visit one section per gesture.
  async function burst(direction, destination) {
    await page.waitForTimeout(240);
    await page.mouse.move(150, 230);
    await page.mouse.wheel(0, direction * 3000);
    await page.waitForTimeout(70);
    await page.mouse.wheel(0, direction * 1000);
    await page.waitForFunction((y) => Math.abs(scrollY - y) < 2, destination);
    await page.waitForTimeout(125);
    assert(Math.abs((await page.evaluate(() => scrollY)) - destination) < 2);
  }
  for (const destination of [studioTop, serviceTop, distance, 0]) await burst(-1, destination);
  await click('[aria-controls="servicesLinks"]');
  await click('#servicesLinks .zList a:nth-child(2)');
  await page.waitForFunction(
    (y) => location.hash === '#services/websites' && Math.abs(scrollY - y) < 2,
    serviceTop,
  );
  await page.locator('.zPanes[data-choice="1"]').waitFor();
  await burst(-1, distance);
  await click('[aria-controls="servicesLinks"]');
  await click('#servicesLinks .zMenuHead a');
  await page.waitForFunction(
    (y) => location.hash === '#services' && Math.abs(scrollY - y) < 2,
    serviceTop,
  );
  await page.locator('.zPanes[data-choice=""]').waitFor();
  await burst(1, studioTop);
  await burst(1, contactTop);
  // Keep one pointer position through the whole trackpad sequence. A new
  // stroke can start before the previous momentum stream has gone quiet.
  await jump('work');
  await page.waitForTimeout(300);
  await page.mouse.move(204, 362);
  for (const [direction, to] of [
    [1, serviceTop],
    [1, studioTop],
    [1, contactTop],
    [-1, studioTop],
    [-1, serviceTop],
    [-1, distance],
  ]) {
    await page.evaluate((direction) => {
      const el = document.elementFromPoint(204, 362);
      const ramp =
        direction > 0
          ? [1, 2, 3, 4, 5, 7, 9, 12, 15, 20, 25, 31, 39, 47, 55, 58, 51, 48, 45, 41]
          : [1, 3, 8, 19, 41, 72, 96, 103, 94, 71, 52];
      for (const step of [...ramp, 36, 21, 14, 8, 5, 3, 2, 1]) {
        el.dispatchEvent(
          new WheelEvent('wheel', {
            bubbles: true,
            cancelable: true,
            clientX: 204,
            clientY: 362,
            deltaY: direction * step,
          }),
        );
      }
    }, direction);
    await page.waitForFunction((y) => Math.abs(scrollY - y) < 1, to);
    await page.mouse.wheel(0, direction);
    await page.waitForTimeout(30);
    assert(Math.abs((await page.evaluate(() => scrollY)) - to) < 2);
  }
  console.log('Bidirectional snaps, stationary-pointer trackpad strokes and Services menu passed.');
  assert.equal(await page.locator('#contact .zTop button').count(), 0);
  assert.equal(await page.locator('.zInvite h2').innerText(), 'Let’s create.');
  await page.goto(origin + '/?motion=reduce');
  await page.locator('html[data-reduced-motion]').waitFor();
  await jump('home');
  assert.equal(await page.locator('#home').evaluate((el) => el.offsetHeight), 800);
  console.log('Desktop controls, shaders and reduced motion passed.');

  await page.setViewportSize({ width: 390, height: 844 });
  await jump('studio');
  assert((await page.locator('.zBoard').boundingBox()).x > 10);
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390);
  const pill = await page.locator('.zDock').boundingBox();
  assert(pill.width < 345 && pill.height <= 46);
  await click('[aria-controls="workLinks"]');
  await click('#workLinks a[href="#work"]');
  await page.waitForFunction(() => location.hash === '#work');
  await page.waitForTimeout(300);
  const phone = await visibleCards();
  await checkProjectLink();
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
  assert.equal(await page.locator('[name=brief]').inputValue(), 'Local preview only');
  await click('.zBriefHead button');
  await page.locator('.zBrief').waitFor({ state: 'hidden' });
  await click('[aria-controls="workLinks"]');
  assert.equal(await page.locator('a[href="/work"]').count(), 0);
  const cases = page.locator('#workLinks .zList a[href^="/work/"]');
  await cases.first().waitFor();
  assert.equal(await cases.count(), 8);
  for (const path of await cases.evaluateAll((nodes) => nodes.map((n) => n.href))) {
    const response = await page.request.get(path);
    assert.equal(response.status(), 200, path);
  }
  await click('#workLinks .zList a[href="/work/casa-sole"]');
  await page.locator('#study').waitFor({ state: 'attached' });
  assert.deepEqual(errors, []);
  console.log('Phone menu, service selection, local draft and all eight project routes passed.');

  assert.equal(await page.locator('a[data-return]').getAttribute('href'), '/?pick=casa-sole#work');
  await click('[aria-label="Next image"]');
  await page.locator('[data-current=true] img[alt="The stone portal"]').waitFor();
  await click('[data-read]');
  await page.locator('nav[aria-label="Case study chapters"] a[href="#palette"]').click();
  await page.waitForFunction(() => location.hash === '#palette');
  await click('a[href="#gallery"].line');
  await page.waitForFunction(() => scrollY < 2);
  assert.equal(await page.locator('[data-current=true] img').getAttribute('alt'), 'The stone portal');
  assert.equal((await page.request.get(origin + '/work')).status(), 404);
  assert.equal((await page.request.get(origin + '/work/concepts/spread')).status(), 404);
  await page.goto(origin + '/?viewer=proof&pick=casa-sole#work');
  await page.locator('.zView[href="/work/casa-sole/proof"]').click();
  await page.locator('main[data-viewer=proof][aria-busy=false] img[alt="Entrance gallery"]').waitFor();
  await page.keyboard.press('ArrowRight');
  await page.locator('[data-current=true] img[alt="The stone portal"]').waitFor();
  const visit = page.locator('[data-project-link=icon]');
  assert.equal(await page.locator('[aria-label="Fit full image"]').count(), 0);
  const destination = await visit.getAttribute('href');
  assert.equal(destination, await page.locator('[data-project-link=text]').first().getAttribute('href'));
  assert.equal(destination, new URL(process.env.CASA_SOLE_URL || 'https://casa-sole.vercel.app/').href);
  assert.equal(await visit.getAttribute('target'), '_blank');
  await click('[aria-controls=project-info]');
  assert.equal(await page.locator('#project-info a').getAttribute('href'), '/work/casa-sole#study');
  await page.keyboard.press('Escape');
  await page.locator('[aria-controls=project-info][aria-expanded=false]').waitFor();
  assert.deepEqual(errors, []);
  console.log('Proof gallery, project destination and case link passed.');
  await click('a[data-return]');
  await page.locator('[data-project-card="casa-sole"][aria-current=true]').waitFor();
  await page.locator('.zTravel').waitFor({ state: 'detached' });
  assert(Math.abs(await page.locator('#work').evaluate((el) => el.getBoundingClientRect().top)) < 2);
  for (const view of ['folio', 'pair', 'atlas']) {
    await page.getByRole('button', { name: view, exact: true }).click();
    if (view === 'folio') await click('[data-step="1"]');
    await click('.zView[href="/work/crumb-and-co/' + view + '"]');
    await page
      .locator('main[data-viewer="' + view + '"] [data-plate] img[alt="Coffee and bakes"]')
      .waitFor();
    await click('[data-plate]');
    await page.keyboard.press('ArrowRight');
    await page.locator('dialog[open] img[alt="Sharing a pastry"]').waitFor();
    await page.keyboard.press('Escape');
    await click('a[data-return]');
    await page.locator('[data-project-card="crumb-and-co"][aria-current=true]').waitFor();
    await page.locator('.zTravel').waitFor({ state: 'detached' });
    assert(Math.abs(await page.locator('#work').evaluate((el) => el.getBoundingClientRect().top)) < 2);
  }
  assert.deepEqual(errors, []);
  console.log('Viewer switch, image enlargement and selected card restoration passed.');

  // A real touch sequence continues moving after the crossing. A viewport
  // resize alone wouldn't catch a pending snap being cancelled mid-drag.
  const phonePage = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  phonePage.setDefaultTimeout(6000);
  await phonePage.goto(origin + '/?motion=full');
  await phonePage.locator('.zHero canvas[data-ready]').waitFor();
  const session = await phonePage.context().newCDPSession(phonePage);
  const touch = (type, y) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: y ? [{ x: 147, y }] : [],
    });
  for (const [from, to, distance] of [
    ['work', 'services', 492],
    ['services', 'studio', 404],
    ['studio', 'contact', 323],
  ]) {
    const destination = await phonePage.evaluate((to) => {
      const y = document.getElementById(to).getBoundingClientRect().top + scrollY;
      scrollTo({ top: y - innerHeight, behavior: 'instant' });
      return y;
    }, to);
    await phonePage.waitForTimeout(420);
    await touch('touchStart', 644);
    for (let i = 1; i <= 18; i++) {
      await touch('touchMove', 644 - Math.round((distance * i) / 18));
      await phonePage.waitForTimeout(16);
    }
    await phonePage.waitForTimeout(120);
    assert(
      (await phonePage.evaluate(() => scrollY)) < destination - 100,
      from + ' snapped under the finger',
    );
    if (to === 'contact') {
      const sheet = await phonePage.locator('.zStudioPage').boundingBox();
      assert(sheet.width < 390 * 0.87 && sheet.width > 390 * 0.75, 'Unexpected phone shrink');
    }
    await touch('touchEnd');
    await phonePage.waitForFunction((y) => Math.abs(scrollY - y) < 2, destination);
  }
  // A short swipe, even with no remaining momentum, advances one mobile section.
  for (const [id, sign] of [
    ['studio', 1],
    ['services', 1],
    ['work', 1],
    ['services', -1],
    ['studio', -1],
    ['contact', -1],
  ]) {
    await phonePage.waitForTimeout(180);
    await touch('touchStart', 500);
    for (let i = 1; i <= 4; i++) await touch('touchMove', 500 + sign * 16 * i);
    await phonePage.waitForTimeout(120);
    await touch('touchEnd');
    await phonePage.waitForFunction(
      (id) => Math.abs(document.getElementById(id).getBoundingClientRect().top) < 2,
      id,
    );
  }
  // A high velocity swipe should settle on exactly the preceding section.
  for (const id of ['studio', 'services', 'work', 'home']) {
    await phonePage.waitForTimeout(160);
    await touch('touchStart', 100);
    for (let i = 1; i <= 5; i++) await touch('touchMove', 100 + 116 * i);
    await touch('touchEnd');
    await phonePage.waitForFunction(
      (id) => Math.abs(document.getElementById(id).getBoundingClientRect().top) < 2,
      id,
    );
  }
  await phonePage.goto(origin + '/services/websites');
  await phonePage.getByRole('heading', { level: 1, name: 'Website design & development' }).waitFor();
  assert.equal(
    await phonePage.locator('link[rel=canonical]').getAttribute('href'),
    'https://zill.website/services/websites',
  );
  assert.equal(await phonePage.evaluate(() => document.body.scrollWidth), 390);
  console.log('Forward and reverse touch snaps and direct service links passed.');
} finally {
  await browser.close();
}
