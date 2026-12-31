// Run from the repository root with node scripts/share-card.mjs.
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const asset = async (file, type) =>
  'data:' + type + ';base64,' + (await readFile('public/zill/' + file)).toString('base64');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(
    `
    <style>
      @font-face {font-family:Onest;src:url("${await asset('onest-latin-wght-normal.woff2', 'font/woff2')}");font-weight:100 900}
      body {margin:0;color:#f5faff;background:#07142e url("${await asset('media/blue.webp', 'image/webp')}") center 46%/cover;
        display:flex;align-items:center;flex-direction:column;justify-content:center;height:100vh}
      div {width:422px;aspect-ratio:214/119;background:currentColor;
        mask:url("${await asset('mark.svg', 'image/svg+xml')}") center/contain no-repeat}
      p {font:500 29px/1.2 Onest;letter-spacing:-.045em;margin:48px 0 0}
    </style>
    <div></div><p>Independent design &amp; development studio</p>
  `,
    { waitUntil: 'load' },
  );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: 'public/zill/share.jpg', quality: 94 });
} finally {
  await browser.close();
}
