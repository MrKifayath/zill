import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import projects from '../projects.json' with { type: 'json' };

const baseURL = process.env.SITE_URL || 'http://127.0.0.1:3100';
await mkdir('review/studies', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const [width, height] of [[1644, 900], [390, 844], [768, 1024]]) {
    const page = await browser.newPage({ baseURL, viewport: { width, height } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    for (const [i, { slug, story }] of projects.entries()) {
      const anchor = i ? slug : 'work';
      const shot = (name, fullPage = false) => page.screenshot({
        path: 'review/studies/' + slug + '-' + width + '-' + name + '.png', fullPage,
      });
      await page.goto('/#' + anchor);
      await page.locator('.project-link[href="/work/' + slug + '"]').waitFor();
      await page.waitForTimeout(1100);
      const gallery = page.locator('.stage');
      const frame = await gallery.boundingBox();
      const preview = await gallery.locator('.media').boundingBox();
      const text = await gallery.locator('.info h2').boundingBox();
      await shot('before');
      await page.locator('.project-link').click();
      const copy = page.locator('.scene-copy.stage');
      await copy.waitFor({ timeout: 3000 });
      assert.deepEqual(await copy.boundingBox(), frame);
      assert.deepEqual(await copy.locator('.info h2').boundingBox(), text);
      const start = await page.locator('.case-art').evaluate(el => {
        const first = el.getAnimations().flatMap(a => a.effect.getKeyframes()).find(k => k.inset || k.left);
        const style = document.createElement('div').style;
        if (first.inset) style.inset = first.inset;
        const { left, top, right, bottom } = first.inset ? style : first;
        return [left, top, right, bottom].map(parseFloat);
      });
      const bounds = await page.locator('.case').boundingBox();
      const inset = [preview.x, preview.y, width - preview.x - preview.width, bounds.height - preview.y - preview.height];
      assert.ok(start.every((value, i) => Math.abs(value - inset[i]) < 1), 'Transition starts at the thumbnail edges');
      assert.equal(await copy.locator('.info').evaluate(el => getComputedStyle(el).opacity), '1');
      if (!story) assert.equal(await page.locator('.case-copy a').first().evaluate(el => getComputedStyle(el).opacity), '0');
      await shot('opening');
      await page.waitForTimeout(190);
      await shot('moving');
      await copy.waitFor({ state: 'detached' });
      await page.waitForTimeout(400);
      await shot('cover');
      await page.locator('a[href="#study"]').click();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await page.locator('article img').evaluateAll(images =>
        Promise.all(images.map(img => { img.loading = 'eager'; return img.decode(); })));
      await shot('page', true);
      if (story) {
        assert.equal(await page.locator('#study h2').count(), story.length);
        assert.equal(await page.locator('.case-copy a, .korr-screen, #film').count(), 0);
        const next = projects[(i + 1) % projects.length];
        assert.equal(await page.locator('#study a[href^="/work/"]').getAttribute('href'), '/work/' + next.slug);
      } else if (slug === 'korr') {
        assert.equal(await page.locator('.case-copy a').first().getAttribute('href'), 'https://github.com/MrKifayath/KORR/releases/latest');
        await page.locator('.case-copy a[href="#compare"]').click();
        const slider = page.getByRole('slider');
        const frame = await slider.boundingBox();
        const layer = await page.locator('#compare img').first().boundingBox();
        assert.ok(Math.abs(layer.width / frame.width - 1919 / 1312) < .001);
        assert.ok(Math.abs(layer.y + layer.width * 177 / 1919 - frame.y) < 1);
        await slider.press('ArrowRight');
        assert.equal(await slider.inputValue(), '45');
        await shot('compare');
        await page.getByRole('button', { name: 'Matte', exact:true }).click();
        await page.getByAltText('Matte preview of the figure and chain').evaluate(img => img.decode());
        await shot('matte');
        await slider.press('Home');
        assert.equal(await slider.inputValue(), '0');
      } else if (slug === 'crumb-and-co') {
        const views = page.getByRole('group', { name: 'Bakery website views' });
        for (const name of ['Shopfront', 'Halfway', 'Counter', 'Product', 'Cake enquiry']) {
          const button = views.getByRole('button', {name,exact:true});
          await button.click();
          assert.equal(await button.getAttribute('aria-pressed'), 'true');
          assert.ok(await page.getByRole('img',{name:name+' on the Crumb & Co. website'}).isVisible());
        }
      } else {
        const film = page.locator('#film video');
        await film.evaluate(video => video.play());
        await film.evaluate(video => video.pause());
      }
      if (slug === 'forma-75') {
        for (const finish of ['Porcelain', 'Obsidian', 'Lavender']) {
          await page.getByRole('button', { name: finish }).click();
          for (const view of ['Dial', 'WASD', 'Full view']) {
            await page.getByRole('button', { name: view }).click();
            await page.getByAltText('Forma 75 in ' + finish + ', ' + view).evaluate(img => img.decode());
          }
        }
      }
      console.log(slug, width, 'gallery, transition, study, media passed');
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
