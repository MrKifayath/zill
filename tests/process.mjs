import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const baseURL = process.env.SITE_URL || 'http://127.0.0.1:3100';
const browser = await chromium.launch({ channel: 'chrome' });
const names = ['Discover', 'Design', 'Develop', 'Launch'];
const errors = [];
await mkdir('review/process', { recursive: true });
const screenshot = async (p, name) => {
  await p.waitForTimeout(1150);
  await p.screenshot({ path: 'review/process/' + name + '.png' });
};
try {
  const preview = await browser.newPage({ baseURL, viewport: { width: 1203, height: 902 } });
  preview.setDefaultTimeout(8000);
  await preview.goto('/#casa-sole');
  await preview.locator('[data-mounted]').waitFor();
  const settleAt = async (index) => {
    await preview.waitForFunction((index) => {
      const services = document.querySelector('#services').getBoundingClientRect();
      const process = document.querySelector('#process').getBoundingClientRect();
      if (index < 0) return Math.abs(services.top) < 1 && process.top >= innerHeight - 1;
      const distance = (process.height - innerHeight) / 3;
      return Math.abs(process.top + distance * index) < 1 &&
        document.querySelector('.build-track').ariaValueNow === String(index + 1);
    }, index);
    await preview.waitForTimeout(250);
  };
  await preview.mouse.wheel(0, 120);
  await settleAt(-1);
  await screenshot(preview, 'services');
  const servicePositions = () => preview.locator('#services, #services h2, #services .rows')
    .evaluateAll(elements => elements.map(el => el.getBoundingClientRect().top));
  const closed = await servicePositions();
  for (const i of [1, 5, 0, 2, 3, 4, 4]) {
    await preview.locator('#services summary').nth(i).click();
    await preview.waitForTimeout(200);
    assert.deepEqual(await servicePositions(), closed, 'Service toggle shifted the page');
  }
  await preview.mouse.wheel(0, 45);
  await preview.waitForFunction(() => document.querySelector('#services').getBoundingClientRect().top < -5);
  await settleAt(-1);
  for (const [delta, index] of [[120, 0], [120, 1], [1100, 2], [120, 3],
    [-120, 2], [-120, 1], [-120, 0], [-600, -1]]) {
    // Keep sending events past the end of the spring, as a hard flick does.
    const burst = index === 1 ? 22 : 1;
    for (let n = 0; n < burst; n++) {
      await preview.mouse.wheel(0, delta);
      if (burst > 1) await preview.waitForTimeout(45);
    }
    await settleAt(index);
  }
  await preview.close();
  console.log('Full-screen Services and all four scroll stops passed in both directions');
  for (const [label, width, height, touch] of [
    ['desktop', 1440, 900, false],
    ['phone', 390, 844, true],
    ['tablet', 1024, 768, false],
    ['small', 360, 740, true],
  ]) {
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
      deviceScaleFactor: touch ? 2 : 1,
    });
    page.on('pageerror', (e) => errors.push(e.message));
    page.setDefaultTimeout(6000);
    await page.goto('/#process');
    const step = (i) => page.locator('.build-labels button').nth(i);
    const track = page.locator('.build-track'),
      split = page.locator('.comparison');
    const check = async (i) => {
      await page.waitForFunction(
        (i) => document.querySelector('.build-track').ariaValueNow === String(i + 1),
        i,
      );
      assert.equal(await step(i).getAttribute('aria-pressed'), 'true');
      assert.equal(
        await page.locator('.build-scene[data-current=true] h2').textContent(),
        names[i] + '.',
      );
      const box = await page.locator('.build-frame').boundingBox();
      assert.ok(Math.abs(box.y) < 1.1);
    };
    await page.locator('[data-mounted]').waitFor();
    if (label === 'desktop') {
      await page.waitForTimeout(800);
      await page.evaluate(() => {
        const art = Array.from(document.querySelectorAll('.build-art'));
        window.path = [];
        function sample() {
          const shown = art.filter((el) => getComputedStyle(el).visibility === 'visible');
          window.path.push([
            shown[0]?.getBoundingClientRect().left,
            Math.max(...shown.map((el) => Number(getComputedStyle(el).opacity))),
          ]);
          window.sampling = requestAnimationFrame(sample);
        }
        sample();
      });
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(120);
      await page.mouse.wheel(0, 240);
      await check(1);
      await page.waitForTimeout(750);
      await page.mouse.wheel(0, -320);
      await page.waitForTimeout(200);
      await page.mouse.wheel(0, 200);
      await page.waitForTimeout(300);
      await page.mouse.wheel(0, -240);
      await check(0);
      await page.waitForTimeout(800);
      const path = await page.evaluate(() => {
        cancelAnimationFrame(window.sampling);
        return window.path;
      });
      const travel = Math.max(...path.map(([x]) => x));
      const jump = Math.max(...path.slice(1).map(([x], i) => Math.abs(x - path[i][0])));
      assert.ok(
        path.every(([, opacity]) => opacity > 0.99),
        'No opaque artwork during handoff',
      );
      assert.ok(travel > 500 && jump / travel < 0.25, 'Skipped transition frames');
      console.log(
        'Sampled frames',
        path.length,
        'largest move',
        Math.round((jump / travel) * 100) + '%',
      );
      const distance = await page.locator('#process').evaluate((el) =>
        (el.offsetHeight - innerHeight) / 3,
      );
      assert.ok(distance >= 450);
      await page.mouse.wheel(0, Math.round(distance * 0.6));
      await check(1);
      await page.waitForTimeout(1450);
      const design = page.locator('.design .build-art');
      const atRest = await design.boundingBox();
      await page.mouse.wheel(0, 45);
      await page.waitForTimeout(250);
      assert.ok(Math.abs((await design.boundingBox()).x - atRest.x) < 1, 'Moved backwards on resume');
      await step(0).click();
      await check(0);
      await page.waitForTimeout(1150);
    }
    await page.locator('.build-lens:not([hidden])').waitFor();
    await page
      .locator('.build-art img')
      .evaluateAll((images) => Promise.all(images.map((img) => img.decode())));
    for (let i = 0; i < 4; i++) {
      if (i) await step(i)[touch ? 'tap' : 'click']();
      await check(i);
      await screenshot(page, label + '-' + names[i]);
      const layout = await page.evaluate(() => {
        const art = document
          .querySelector('.build-scene[data-current=true] .build-art')
          .getBoundingClientRect();
        const title = document
          .querySelector('.build-scene[data-current=true] h2')
          .getBoundingClientRect();
        const desc = document.querySelector('.build-scene[data-current=true] p').getBoundingClientRect();
        const width = document.querySelector('.build-track').getBoundingClientRect().width;
        return {
          overflow: document.body.scrollWidth > innerWidth,
          overlap: [title, desc].some(
            (b) => b.top < art.bottom && b.bottom > art.top && b.left < art.right && b.right > art.left,
          ),
          progress: document.querySelector('.build-track span').getBoundingClientRect().width / width,
        };
      });
      assert.equal(layout.overflow, false);
      assert.equal(layout.overlap, false);
      assert.ok(Math.abs(layout.progress - (i + 1) / 4) < 0.01);
    }
    if (label === 'tablet' || label === 'small') {
      console.log(label, 'layouts passed');
      await page.close();
      continue;
    }
    await step(0).click();
    await check(0);
    const rail = await track.boundingBox();
    const drag = async (box, start, end, vertical = 0) => {
      const x = box.x + box.width * start,
        y = box.y + box.height / 2;
      const dx = box.width * (end - start);
      if (!touch) {
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + dx, y + vertical, { steps: 12 });
        await page.mouse.up();
        return;
      }
      const cdp = await page.context().newCDPSession(page);
      const sample = (type, t) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx * t, y: y + vertical * t }],
        });
      await sample('touchStart', 0);
      for (let n = 1; n <= 12; n++) await sample('touchMove', n / 12);
      await sample('touchEnd', 1);
      await cdp.detach();
    };
    await drag(rail, 0.06, 0.97);
    await check(3);
    await drag(rail, 0.97, 0.71);
    await check(2);
    await page.waitForTimeout(720);
    const region = await split.boundingBox();
    await drag(region, 0.5, 0.82);
    assert.ok(Number(await split.getAttribute('aria-valuenow')) >= 80);
    await check(2);
    await screenshot(page, label + '-split');
    const held = await split.getAttribute('aria-valuenow');
    await step(3).click();
    await check(3);
    await step(2).click();
    await check(2);
    assert.equal(await split.getAttribute('aria-valuenow'), held);
    await page.waitForTimeout(680);
    if (touch) {
      const before = await page.evaluate(() => scrollY);
      await drag(region, 0.52, 0.52, -165);
      await page.waitForFunction((before) => scrollY > before + 50, before);
      assert.ok(Number(await split.getAttribute('aria-valuenow')) >= 80);
    } else {
      await split.press('Home');
      await split.press('ArrowRight');
      assert.equal(await split.getAttribute('aria-valuenow'), '2');
      await track.press('End');
      await check(3);
      await track.press('Home');
      await check(0);
      await step(0).press('ArrowRight');
      await check(1);
      await page.mouse.click(rail.x + 0.94 * rail.width, rail.y + 20);
      await check(3);
      for (const [i, x] of [0.12, 0.38, 0.63, 0.81].entries()) {
        await page.mouse.click(rail.x + x * rail.width, rail.y + 20);
        await check(i);
      }
      await page.mouse.wheel(0, 900);
      await page.waitForFunction(
        () => Math.abs(document.querySelector('#studio').getBoundingClientRect().top) < 1,
      );
      await page.mouse.wheel(0, -900);
      await page.waitForFunction(
        () => Math.abs(document.querySelector('#studio').getBoundingClientRect().top - innerHeight) < 1,
      );
      await check(3);
      for (const i of [2, 1, 0, 1, 2, 3]) {
        const distance = await page.evaluate(() =>
          Math.round((document.querySelector('#process').offsetHeight - innerHeight) / 3),
        );
        const direction = i + 1 > Number(await track.getAttribute('aria-valuenow')) ? 1 : -1;
        await page.mouse.wheel(0, direction * distance);
        await check(i);
        await page.waitForTimeout(680);
      }
      await step(0).click();
      await check(0);
      await page.mouse.wheel(0, -420);
      await page.waitForFunction(
        () => document.querySelector('#process').getBoundingClientRect().top > 350,
      );
      await page.getByRole('navigation').getByText('Let’s talk').click();
      await page.waitForFunction(
        () => Math.abs(document.querySelector('#contact').getBoundingClientRect().top) < 1,
      );
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/?motion=reduce#process');
      const develop = page.locator('.method-list button').nth(2);
      await develop.click();
      assert.equal(await develop.getAttribute('aria-pressed'), 'true');
      await page.locator('.folio-method .comparison').waitFor();
      await page.waitForTimeout(400);
      assert.equal(
        await page.locator('#process').evaluate((el) => el.getAnimations({ subtree: true }).length),
        0,
      );
      await page.goto('/?motion=full#process');
      await page.locator('html[data-full-motion]').waitFor();
      await step(1).click();
      await page.waitForFunction(() => {
        const plate = document.querySelector('.design .build-art');
        const alpha = Number(getComputedStyle(plate).opacity);
        return alpha > 0 && alpha < 1;
      });
      await page.waitForFunction(() => {
        const heading = document.querySelector('.design h2 > span');
        const alpha = Number(getComputedStyle(heading).opacity);
        return alpha > 0 && alpha < 1 && heading.getAnimations().length > 0;
      });
      await check(1);
    }
    console.log(label, 'passed');
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
