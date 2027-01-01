import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const base = process.env.BASE_URL || 'http://127.0.0.1:3138';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(11000);
  for (const path of ['/missing-page', '/work/no-such-project', '/services/no-such-service']) {
    const missing = await page.goto(base + path);
    assert.equal(missing.status(), 404, path);
    assert.equal(page.url(), base + path);
    assert.match(await page.locator('main h1').innerText(), /Page not found/, path);
    assert(await page.locator('meta[name="robots"][content*="noindex"]').count(), path);
    assert(await page.locator('main a[href="/#work"]').isVisible(), path);
    assert(await page.getByRole('link', { name: 'Back home' }).isVisible(), path);
  }
  const errors = [];
  const films = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.url());
  });
  page.on('request', (req) => {
    if (/\.(mp4|webm)$/.test(req.url())) films.push(req.url());
  });
  const home = await page.request.get(base);
  assert.match(home.headers()['content-security-policy'], /frame-ancestors 'none'/);
  assert.match(home.headers()['content-security-policy'], /script-src-attr 'none'/);
  assert.equal(home.headers()['x-content-type-options'], 'nosniff');
  assert.equal(home.headers()['x-powered-by'], undefined);
  const xml = await (await page.request.get(base + '/sitemap.xml')).text();
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]));
  assert.equal(new Set(urls.map((u) => u.href)).size, 20);
  const titles = new Set(),
    descriptions = new Set(),
    previews = new Set();
  const services = [];
  for (const url of urls) {
    assert.equal(url.origin, 'https://zill.website');
    const path = url.pathname;
    const response = await page.request.get(base + path, { maxRedirects: 0 });
    assert.equal(response.status(), 200, path);
    const meta = await page.evaluate(
      (html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const schema = [...doc.querySelectorAll('script[type="application/ld+json"]')].map((n) =>
          JSON.parse(n.textContent),
        );
        return {
          title: doc.title,
          description: doc.querySelector('meta[name="description"]')?.content,
          canonical: doc.querySelector('link[rel="canonical"]')?.href,
          image: doc.querySelector('meta[property="og:image"]')?.content,
          service: schema.find((entry) => entry['@type'] === 'Service')?.url,
          h1: doc.querySelectorAll('h1').length,
        };
      },
      await response.text(),
    );
    assert.equal(meta.canonical, url.href);
    assert(meta.title && meta.description && meta.image, path);
    titles.add(meta.title);
    descriptions.add(meta.description);
    const image = new URL(meta.image);
    assert.equal(image.origin, url.origin);
    if (!previews.has(image.pathname))
      assert.equal((await page.request.head(base + image.pathname)).status(), 200, meta.image);
    previews.add(image.pathname);
    if (path.startsWith('/services/')) {
      services.push(path);
      assert.equal(meta.service, url.href);
      assert.equal(meta.h1, 1);
    }
  }
  assert.equal(titles.size, 20);
  assert.equal(descriptions.size, 20);
  assert.equal(services.length, 9);
  const serviceLinks = await page.evaluate((html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return [...doc.querySelectorAll('#services a[href^="/services/"]')].map((a) =>
      a.getAttribute('href'),
    );
  }, await home.text());
  assert.deepEqual(serviceLinks.sort(), [...services].sort(), 'All services linked in homepage HTML');
  console.log('20 canonical URLs, titles, descriptions, social images and 9 Service schemas passed.');
  const finance = ['closexpay-invoicing', 'closexpay-dashboard', 'finmatrix-dashboard'].map(
    (s) => '/work/' + s,
  );
  await page.goto(base + '/#contact');
  assert.equal(await page.locator('footer a[href="/privacy"]').count(), 1);
  assert.equal(
    await page.locator('meta[property="og:image"]').getAttribute('content'),
    'https://zill.website/zill/share.jpg',
  );
  await page.goto(base + '/privacy');
  await page.getByRole('link', { name: 'Make a privacy request' }).click();
  assert.equal(await page.locator('main select[name=need]').inputValue(), 'Privacy request');
  for (const path of ['/privacy', '/services', ...services, ...finance]) {
    await page.goto(base + path, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    for (const width of [1280, 820, 390, 320]) {
      await page.setViewportSize({ width, height: 820 });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
        path + ' ' + width,
      );
    }
    if (finance.includes(path)) {
      assert.match(await page.locator('#brief').textContent(), /NDA/);
      await page.setViewportSize({ width: 667, height: 375 });
      const rect = await page.locator('[data-current=true] img').boundingBox();
      assert(
        rect && rect.height > 170 && rect.width > 300,
        'No room for the landscape transaction screen',
      );
      await page.setViewportSize({ width: 390, height: 844 });
      assert.equal(await page.locator('#brief section').count(), 3);
      assert(await page.locator('#brief a[href^="/services/"]').count());
      const shots = await page
        .locator('#brief figure img')
        .evaluateAll((images) =>
          images.map((img) => [
            img.src,
            Number(img.getAttribute('width')),
            Number(img.getAttribute('height')),
          ]),
        );
      assert.equal(shots.length, path.includes('finmatrix') ? 2 : 3);
      for (const [i, [src, w, h]] of shots.entries()) {
        if (i) await page.locator('[aria-label="Next image"]').click();
        const current = page.locator('[data-current=true] img');
        await page.waitForFunction(
          (src) => document.querySelector('[data-current=true] img')?.src === src,
          src,
        );
        assert(src.startsWith(base + '/preview/') && w === 1800);
        assert.equal((await page.request.get(src)).status(), 404);
        const id = new URL(src).pathname.split('/').pop();
        assert.equal((await page.request.get(base + '/art/finance/' + id + '-full.webp')).status(), 404);
        assert.equal((await page.request.get(base + '/art/finance/' + id + '.webp')).status(), 404);
        await current.evaluate((img) => img.decode());
        assert.deepEqual(
          await current.evaluate((img) => [
            img.naturalWidth,
            img.naturalHeight,
            getComputedStyle(img).objectFit,
            getComputedStyle(img.closest('[data-current]')).maskImage,
          ]),
          [w, h, 'contain', 'none'],
        );
        assert.equal(await page.locator('a[href^="/preview/"]').count(), 0);
        await page.locator('#gallery button[aria-label^="Inspect "]').click();
        const preview = page.locator('dialog[data-preview][open]');
        await preview.locator('img').evaluate((img) => img.decode());
        assert.equal(await preview.locator('img').evaluate((img) => img.src), src);
        await preview.getByRole('button', { name: 'Zoom in' }).click();
        assert.equal(await preview.locator('img').evaluate((img) => img.clientWidth), 1800);
        await page.keyboard.press('Escape');
        await preview.waitFor({ state: 'detached' });
      }
    } else if (services.includes(path)) {
      const cta = page.locator('main a.zProject').first();
      const followUp = page.locator('main a.zProject').last();
      assert.equal(await followUp.getAttribute('href'), await cta.getAttribute('href'), path);
      assert.equal(await followUp.innerText(), await cta.innerText(), path);
      assert.equal(await page.locator('main img:not([alt]), main img[alt=""]').count(), 0, path);
      const need = new URL(await cta.evaluate((el) => el.href)).searchParams.get('need');
      assert(need);
      await cta.click();
      await page.locator('.zCompose:not([inert])').waitFor();
      assert.equal(await page.locator('.zNeed select').inputValue(), need, path);
    }
  }
  console.log('Responsive layouts, restricted finance previews and service enquiry selections passed.');
  for (const [width, group, slug] of [
    [390, 'websites', 'ecommerce'],
    [1280, 'websites', 'interactive-websites'],
    [320, 'software-automation', 'dashboard-design'],
  ]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(base + '/#services/' + group);
    const path = '/services/' + slug;
    const link = page.locator(`.zService[data-expanded=true] a[href="${path}"]`);
    await link.click();
    await page.waitForURL(base + path);
    assert.equal(await page.locator('main h1').count(), 1);
  }
  console.log('Specialist service links open from the expanded homepage cards.');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(base + '/work/korr');
  assert.equal(await page.locator('#brief [data-focus]').count(), 4);
  const current = page.locator('#gallery [data-current=true] img');
  assert((await current.getAttribute('src')).endsWith('/art/korr-cover.webp'));
  for (const [width, height] of [
    [1366, 900],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    const slider = page.locator('#compare input[type=range]');
    await slider.scrollIntoViewIfNeeded();
    for (const mode of ['Matte', 'Checkerboard']) {
      await page.locator('#compare button').filter({ hasText: mode }).click();
      await page.waitForFunction(() =>
        [...document.querySelectorAll('#compare img')].every(
          (img) => img.naturalWidth === 1919 && img.getBoundingClientRect().height > 0,
        ),
      );
      const before = Number(await slider.inputValue());
      await slider.press('ArrowRight');
      assert.equal(Number(await slider.inputValue()), before + 1);
    }
    assert.equal(await page.locator('#identity img').getAttribute('src'), '/art/korr-selection.webp');
    await page.locator('#gallery').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
    await page.locator('[aria-label="Show Subject selection"]').click();
    const detail = page.locator('[data-current=true] img[alt="Subject selection"]');
    await detail.waitFor();
    const box = await detail.boundingBox();
    assert(Math.abs(box.x + box.width / 2 - width / 2) < 1 && box.width > width * 0.75);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(base + '/work/crumb-and-co');
  await page.locator('[aria-label="Show Packaging"]').click();
  await page.locator('[data-current=true] img[alt="Packaging"]').waitFor();
  assert.equal(await current.evaluate((img) => getComputedStyle(img).objectFit), 'scale-down');
  assert((await current.getAttribute('src')).endsWith('/art/crumb/pastry-on-wrapping.webp'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[aria-label="Show Shop window"]').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-current=true] img')?.currentSrc.endsWith('window-phone.webp'),
  );
  await page.setViewportSize({ width: 1280, height: 800 });
  console.log('KORR cover, step details and responsive Crumb & Co. gallery passed.');
  await page.goto(base + '/work/spin-cycle');
  for (const label of ['Embroidered jacket', 'Identity detail', 'Booking experience']) {
    const thumbnail = page.getByRole('button', { name: 'Show ' + label, exact: true });
    await thumbnail.locator('img').evaluate((img) => img.decode());
    await thumbnail.click();
    await page.locator(`#gallery [data-current=true] img[alt="${label}"]`).evaluate((img) => img.decode());
  }
  console.log('Spin Cycle gallery and thumbnails decoded successfully.');
  await page.goto(base + '/work/casa-sole');
  assert.equal(await page.locator('video').count(), 0);
  assert.equal(await page.locator('#homes').count(), 1);
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await page.locator('[aria-label="Show Corte, Menorca"]').click();
    await page.waitForFunction(
      () => document.querySelector('[data-current=true] img')?.naturalWidth === 2400,
    );
    await page.locator('[data-current=true] img[alt="Corte, Menorca"]').waitFor();
    const arrow = await page.locator('[aria-label="Next image"]').boundingBox();
    assert(arrow.x + arrow.width <= width);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  }
  {
    const slug = 'forma-75';
    films.length = 0;
    await page.goto(base + '/work/' + slug);
    const video = page.locator('video').first();
    await video.scrollIntoViewIfNeeded();
    assert(await video.getAttribute('poster'));
    assert.deepEqual(films, []);
    await video.evaluate((v) => v.play());
    assert((await video.evaluate((v) => v.currentSrc)).endsWith('.webm'));
    await video.evaluate((v) => v.pause());
  }
  console.log('Casa Sole stills and on-demand Forma 75 film passed.');
  await page.goto(base + '/?pick=finmatrix-dashboard#work');
  await page.locator('.zView[href="/work/finmatrix-dashboard"]').waitFor();
  await page.locator('#work canvas[data-ready]').waitFor();
  await page.locator('[data-step="1"]').click();
  await page.locator('.zView[href="/work/forma-75"]').waitFor();
  await page.locator('[data-step="-1"]').click();
  await page.locator('.zView[href="/work/finmatrix-dashboard"]').waitFor();
  console.log('Eight-card gallery wraps in both directions.');
  const gallery = page.locator('#work canvas');
  const extension = await gallery.evaluateHandle((canvas) =>
    canvas.getContext('webgl2').getExtension('WEBGL_lose_context'),
  );
  assert(await extension.evaluate((ext) => !!ext));
  await extension.evaluate((ext) => ext.loseContext());
  await page.waitForFunction(() => {
    const tile = document.querySelector('[data-slot][aria-current=true]');
    return (
      !document.querySelector('#work canvas[data-ready]') &&
      getComputedStyle(tile).backgroundImage.includes('finmatrix-dashboard-card.webp')
    );
  });
  await extension.evaluate((ext) => ext.restoreContext());
  await page.locator('#work canvas[data-ready]').waitFor();
  // Check the transition itself. The first and last frames alone miss a cover swap.
  await page.locator('.zView[href="/work/finmatrix-dashboard"]').click();
  const flight = await page.waitForFunction(() => {
    const image = document.querySelector('.zTravel img');
    if (!image?.getAnimations().some((a) => a.effect.getKeyframes().some((frame) => frame.clipPath)))
      return false;
    const layers = [image, image.parentElement, image.closest('.zTravel')];
    return {
      url: image.currentSrc,
      faded: layers.some((el) =>
        el
          .getAnimations()
          .some((a) => a.effect.getKeyframes().some((frame) => Number(frame.opacity) < 1)),
      ),
    };
  });
  await page.locator('.zTravel').waitFor({ state: 'detached' });
  assert.deepEqual(await flight.jsonValue(), {
    url: await current.evaluate((img) => img.currentSrc),
    faded: false,
  });
  console.log('FinMatrix opens the screenshot directly without fading the artwork.');
  // Direct links should paint real preview art before scripts or full images arrive.
  const cold = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await cold.route(/\.(?:js|webp)(?:\?|$)/, (route) => route.abort());
  for (const section of ['work', 'studio']) {
    await cold.goto(base + '/#' + section);
    await cold.locator('#' + section).scrollIntoViewIfNeeded();
    const layers = await cold.evaluate((section) => {
      const work = section === 'work';
      const targets = work ? '.zTiles a[aria-current=true]' : '.zPeople, .zFrame';
      return [...document.querySelectorAll(targets)].map((el) => {
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el, work ? null : '::before');
        return (
          rect.bottom > 0 &&
          rect.top < innerHeight &&
          rect.width > 0 &&
          style.backgroundImage.includes('data:image/webp') &&
          (!work || Number(getComputedStyle(el.parentElement).opacity) > 0.5)
        );
      });
    }, section);
    assert(layers.length >= (section === 'work' ? 1 : 2) && layers.every(Boolean), section);
  }
  await cold.close();
  console.log('Work and Studio previews passed with scripts and full images blocked.');
  // Hold back the shader to test the loading state independently of network speed.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('studio-motion', 'reduce'));
  let releaseShader;
  const delayed = new Promise((resolve) => {
    releaseShader = resolve;
  });
  await page.route('**/seam.glsl', async (route) => {
    await delayed;
    await route.continue();
  });
  try {
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () =>
        Number(getComputedStyle(document.querySelector('.zBoot')).opacity) > 0.5 &&
        !document.querySelector('.zHero[data-started]'),
    );
  } finally {
    releaseShader();
  }
  await page.locator('html[data-full-motion] .zHero canvas[data-ready]').waitFor();
  await page.locator('.zBoot').waitFor({ state: 'hidden' });
  await page.unrouteAll({ behavior: 'wait' });
  console.log('Delayed startup, full motion default and loading mark passed.');
  await page.addInitScript(() => {
    // Simulate a browser without WebGL on either the main thread or workers.
    Object.defineProperty(HTMLCanvasElement.prototype, 'transferControlToOffscreen', {
      value: undefined,
    });
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : original.call(this, type, ...args);
    };
  });
  await page.goto(base);
  await page.locator('.zHero[data-started] .zMark').waitFor();
  assert.equal(await page.locator('.zHold').isVisible(), false);
  await page.locator('.zBase a').click();
  await page.locator('#work:not([inert]) .zView').waitFor();
  assert.deepEqual(errors, []);
  console.log('Gallery context loss and restoration and static homepage passed.');
} finally {
  await browser.close();
}
