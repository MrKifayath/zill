import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

const browser = await chromium.launch({ channel: 'chrome' });
const baseURL = process.env.SITE_URL || 'http://127.0.0.1:3100';
const errors = [];
await mkdir('review', { recursive: true });
try {
  const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(6000);
  const phase = (name) => page.locator('[data-phase="' + name + '"]').waitFor();
  await page.goto('/');
  await phase('landing');
  const anims = await page.evaluate(() =>
    document.getAnimations().map((a) => [a.animationName, a.effect.getTiming().delay]),
  );
  assert.deepEqual(
    anims.filter(([name]) => name === 'lift-line').map((a) => a[1]),
    [0, 125, 250],
  );
  assert.ok(anims.some(([name]) => name === 'open-pill'));
  await page.waitForTimeout(265);
  await page.screenshot({ path: 'review/reveal.png' });
  await page.waitForTimeout(350);
  await page.screenshot({ path: 'review/action.png' });
  await phase('hero');
  const floor = () => page.locator('.floor').evaluate((el) => el.style.transform);
  const idle = await floor();
  await page.waitForTimeout(1500);
  assert.notEqual(await floor(), idle);
  const session = await page.context().newCDPSession(page);
  async function suspend(ms) {
    await session.send('Page.setWebLifecycleState', { state: 'frozen' });
    await new Promise((resolve) => setTimeout(resolve, ms));
    await session.send('Page.setWebLifecycleState', { state: 'active' });
  }
  await suspend(850);
  const wake = await floor();
  await page.waitForFunction((prev) => document.querySelector('.floor').style.transform !== prev, wake, {
    timeout: 1200,
  });
  await page.mouse.move(830, 430);
  await page.mouse.down();
  await page.mouse.move(944, 485, { steps: 5 });
  await page.waitForFunction(() => document.querySelector('.drag').matches(':active'));
  await page.mouse.up();
  await page.mouse.wheel(0, 120);
  await page.waitForFunction(() => scrollY === 120);
  await page.evaluate(() => scrollTo(0, 0));
  await phase('hero');
  await page.locator('.replay').click();
  await phase('fan');
  await suspend(3050);
  await page.locator('[data-phase=hero]').waitFor({ timeout: 1200 });
  console.log(
    'Passed stagger, idle, tab freeze during intro and during rest, drag and wheel after wake.',
  );

  await page.evaluate(() => {
    window.loss = document
      .querySelector('.glass')
      .getContext('webgl2')
      .getExtension('WEBGL_lose_context');
    window.loss.loseContext();
  });
  await page.locator('[data-renderer=canvas]').waitFor();
  await page.waitForTimeout(260);
  await page.evaluate(() => window.loss.restoreContext());
  await page.locator('[data-renderer=webgl]').waitFor();
  await page.locator('.intro .pill').click();
  await phase('travel');
  await page.waitForFunction(() => scrollY === 1125);
  await page.evaluate(() => {
    const heading = document.querySelector('#services h2');
    scrollBy(0, heading.getBoundingClientRect().top - 18);
  });
  await page.waitForFunction(() => document.querySelector('#services > div').style.maskImage !== '');
  await page.screenshot({ path: 'review/header-crossing.png' });
  await page.locator('nav').getByText('Services').click();
  await page.waitForFunction(() => document.querySelector('#services > div').style.maskImage === '');
  await page.close();
  console.log('Passed WebGL loss, restoration and camera journey.');

  const slow = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 } });
  slow.on('pageerror', (e) => errors.push(e.message));
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await slow.route('**/*.js*', async (route) => {
    await gate;
    await route.continue();
  });
  await slow.goto('/', { waitUntil: 'commit' });
  await slow.locator('.intro .pill').waitFor({ timeout: 4500 });
  assert.equal(await slow.locator('[data-mounted]').count(), 0);
  await slow.screenshot({ path: 'review/slow.png' });
  release();
  await slow.locator('[data-phase=hero]').waitFor({ timeout: 5000 });
  assert.equal(await slow.locator('body[data-opening]').count(), 0);
  await slow.getByRole('button', { name: 'Menu' }).click();
  await slow.locator('.menu-replay').click();
  await slow.locator('[data-phase=landing]').waitFor();
  await slow.waitForTimeout(545);
  await slow.screenshot({ path: 'review/phone-reveal.png' });
  await slow.locator('[data-phase=hero]').waitFor();
  await slow.emulateMedia({ reducedMotion: 'reduce' });
  await slow.goto('/');
  await slow.locator('.folio-hero').waitFor();
  await slow.locator('html[data-reduced-motion]').waitFor();
  await slow.reload();
  await slow.locator('[data-phase=hero]').waitFor();
  assert.equal(await slow.evaluate(() => document.getAnimations().length), 0);
  await slow.getByRole('button', { name: 'Enable motion' }).click();
  await slow.locator('.sculpture[data-phase=hero]').waitFor();
  await slow.close();
  const poster = await browser.newPage({ baseURL });
  poster.on('pageerror', (e) => errors.push(e.message));
  await poster.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await poster.goto('/');
  await poster.locator('[data-renderer=poster] .poster').waitFor({ timeout: 3000 });
  assert.equal(await poster.locator('.replay').isVisible(), false);
  await poster.locator('.intro .pill').click();
  await poster.locator('.gallery:not([inert])').waitFor({ timeout: 3500 });
  assert.deepEqual(errors, []);
  console.log('Passed delayed hydration, phone replay, reduced motion and no canvas.');
} finally {
  await browser.close();
}
