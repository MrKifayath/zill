import sharp from 'sharp';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

const baseURL = process.env.SITE_URL || 'http://127.0.0.1:3100';
const browser = await chromium.launch({ channel: 'chrome' });
await mkdir('review', { recursive: true });
try {
  for (const [width, height] of [[950,902], [1440,900], [1280,720], [768,1024], [390,844], [320,640], [720,450]]) {
    const touch = width <= 390;
    // A 1440x900 window at 200% has a 720x450 CSS layout viewport.
    const page = await browser.newPage({ baseURL, viewport: {width,height}, hasTouch:touch,
      reducedMotion:width===950?'reduce':'no-preference',
      isMobile:touch, deviceScaleFactor: width === 720 ? 2 : 1 });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      const draw = WebGL2RenderingContext.prototype.drawArrays;
      window.quoteFrames = [];
      WebGL2RenderingContext.prototype.drawArrays = function(...args) {
        if (this.canvas.classList.contains('quote-ray')) window.quoteFrames.push(performance.now());
        return draw.apply(this,args);
      };
    });
    await page.goto('/#pricing');
    await page.locator('[data-mounted]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    const quote = page.locator('#pricing .pill');
    const title = page.locator('#quote-title');
    const shot = name => page.screenshot({path:'review/quote-'+name+'.png'});
    const at = id => page.waitForFunction(id => Math.abs(document.querySelector(id).getBoundingClientRect().top) <= 1, id);
    await at('#pricing');
    await page.locator('#pricing[data-renderer=webgl]').waitFor();
    await page.waitForTimeout(1150);
    const bounds = await title.boundingBox();
    const button = await quote.boundingBox();
    console.log(width, bounds.height, button.y + button.height);
    assert.equal(await page.evaluate(() => document.body.scrollWidth > innerWidth), false);
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width + 1);
    assert.ok(button.y + button.height <= height);
    if (touch) {
      const firstLine = await title.evaluate(el => {
        const range = document.createRange();
        range.selectNodeContents(el.firstChild);
        return range.getBoundingClientRect().height;
      });
      assert.ok(bounds.height > firstLine * 1.4 && bounds.height < firstLine * 2.5);
    }
    await shot(width);
    if (width === 1440 || width === 950) {
      const patch = (name, box) => sharp('review/quote-'+name+'.png').extract({
        left:Math.floor(box.x), top:Math.floor(box.y), width:Math.floor(box.width),
        height:Math.floor(box.height),
      }).removeAlpha().raw().toBuffer();
      async function difference(a,b,rect) {
        const first = await patch(a,rect), last = await patch(b,rect);
        let changed = 0, ink = 0;
        for (let i=0;i<first.length;i+=3) {
          if (Math.abs(first[i]-last[i])>10) changed++;
          if (first[i]<60 && last[i]>125) ink++;
        }
        console.log(a,b,changed,'lit pixels,',ink,'ink highlights');
        return {changed,ink};
      }
      if (width===1440) {
        await page.waitForTimeout(3150);
        await shot('idle');
        for (const corner of [{x:0,y:60,width:180,height:385},{x:1110,y:700,width:330,height:200}]) {
          assert.ok((await difference(width,'idle',corner)).changed>1500,'stationary corner');
        }
        // The lower-left patch should brighten during a crossing and return
        // to normal even if the mouse is left in the middle of that patch.
        const patch = {x:220,y:705,width:300,height:170};
        await page.mouse.move(130,740);
        await page.mouse.move(390,780,{steps:23});
        await page.waitForTimeout(100);
        await shot('crossing');
        await page.waitForTimeout(1500);
        await shot('parked');
        const during = await difference('idle','crossing',patch);
        const after = await difference('idle','parked',patch);
        assert.ok(during.changed>900 && after.changed<during.changed*.35,'light stayed attached to mouse');
      } else {
        // Reproduce the desktop preview where the browser requests reduced
        // motion. Moving over the canvas and words must work before CTA hover.
        await page.mouse.move(160,640);
        await page.mouse.move(320,730,{steps:14});
        await page.waitForTimeout(75);
        await shot('quiet-background');
        const marked = {x:55,y:625,width:470,height:245};
        assert.ok((await difference(width,'quiet-background',marked)).changed>1000);
        await page.waitForTimeout(570);
        await shot('quiet-parked');
        assert.equal((await difference(width,'quiet-parked',marked)).changed,0,'stationary ray');
        await page.mouse.move(710,401,{steps:15});
        await page.waitForTimeout(640);
        await shot('quiet-word');
        const right = { ...bounds,x:620,width:195 };
        assert.ok((await difference(width,'quiet-word',right)).ink>60);
        await page.waitForTimeout(400);
        await shot('quiet-rest');
        assert.equal((await difference('quiet-word','quiet-rest',right)).changed,0,'held word drifted');
        await page.mouse.move(258,401,{steps:24});
        await page.waitForTimeout(650);
        await shot('quiet-left');
        assert.ok((await difference(width,'quiet-left',right)).ink<25);
        assert.ok((await difference(width,'quiet-left',{...bounds,width:235})).ink>60);
        await quote.hover();
        await page.waitForTimeout(600);
        await shot('quiet-button');
        assert.ok((await difference(width,'quiet-button',button)).ink>35);
        // A settled button may illuminate its bevel but must not throw
        // a new beam across the upper left of the page or the heading.
        const upstream = {x:180,y:95,width:330,height:365};
        assert.equal((await difference(width,'quiet-button',upstream)).ink,0);
        assert.ok((await difference(width,'quiet-button',upstream)).changed<50,'new beam on hover');
        await quote.click();
      }
      if (width === 1440) {
        await page.mouse.move(65,285);
        await page.waitForTimeout(290);
        await shot('edge');
        await page.mouse.move(bounds.x + bounds.width * .62, bounds.y + bounds.height * .5);
        await page.waitForTimeout(420);
        await shot('type');
        assert.ok((await difference(width,'type',bounds)).ink>30);
        const word = { ...bounds,x:bounds.x+bounds.width*.51,width:bounds.width*.24 };
        const start = { ...bounds,width:bounds.width*.23 };
        await page.waitForTimeout(1050);
        await shot('hold');
        assert.ok((await difference(width,'hold',word)).ink>60,'held word lost its highlight');
        await page.mouse.move(bounds.x+bounds.width*.13,bounds.y+bounds.height*.52,{steps:28});
        await shot('wake');
        await page.waitForTimeout(970);
        await shot('moved');
        assert.ok((await difference(width,'moved',start)).ink>60,'highlight did not follow pointer');
        assert.ok((await difference(width,'moved',word)).ink<30,'old highlight remained pinned');
        const copy = await page.locator('.quote-copy').boundingBox();
        await page.mouse.move(copy.x+copy.width*.45,copy.y+copy.height*.25,{steps:16});
        await page.waitForTimeout(750);
        await shot('copy');
        assert.ok((await difference(width,'copy',copy)).ink>15,'copy did not catch light');
        await page.mouse.move(button.x-60, button.y-55);
        await shot('approach');
        await quote.hover();
        await page.evaluate(()=>window.quoteFrames.length=0);
        await page.waitForTimeout(385);
        await shot('half');
        await page.waitForTimeout(690);
        await shot('hover');
        console.log('Hover draws per second', await page.evaluate(()=>{
          const times = window.quoteFrames;
          return Math.round(1000*(times.length-1)/(times.at(-1)-times[0]));
        }));
        assert.deepEqual(await quote.boundingBox(),button);
        assert.deepEqual(await title.boundingBox(),bounds);
        assert.ok((await difference(width,'hover',bounds)).ink<45,'hover lit a distant word');
        assert.ok((await difference(width,'hover',button)).ink>45);
        await page.mouse.move(button.x+button.width*.5,button.y-5);
        await page.waitForTimeout(85);
        await shot('rim');
        assert.ok((await difference(width,'rim',button)).ink>35,'rim disappeared abruptly');
        await quote.hover();
        await page.waitForTimeout(250);
        await page.mouse.move(60,36);
        await page.waitForTimeout(295);
        await shot('leave');
        await page.waitForTimeout(575);
        await page.keyboard.press('Tab');
        assert.ok(await quote.evaluate(el => el.matches(':focus-visible')));
        await page.waitForTimeout(960);
        await shot('keyboard');
        assert.ok((await difference(width,'keyboard',button)).ink>45);
        await page.keyboard.press('Enter');
        await page.waitForTimeout(170);
        await shot('transition');
      }
    } else if (touch) await quote.tap();
    else await quote.click();
    await at('#contact');
    assert.ok(page.url().endsWith('#contact'));
    if(width===1440) {
      await shot('contact');
      await page.waitForTimeout(220);
      const count = await page.evaluate(()=>window.quoteFrames.length);
      await page.waitForTimeout(250);
      assert.equal(await page.evaluate(()=>window.quoteFrames.length),count);
    }
    await page.goBack();
    await at('#pricing');
    if (width === 1440) {
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.mouse.move(100,200);
      await page.waitForTimeout(650);
      const center = {x:360,y:270,width:680,height:330};
      const still = await page.screenshot({clip:center,path:'review/center-before.png'});
      await page.waitForTimeout(600);
      const after = await page.screenshot({clip:center,path:'review/center-after.png'});
      assert.ok(still.equals(after),'reduced motion center changed');
      await page.goto('/?motion=reduce#pricing');
      await page.locator('.folio #pricing').waitFor();
      assert.equal(await page.locator('#pricing canvas').count(), 0);
      await page.waitForTimeout(1100);
      const frozen = await shot('still');
      await page.waitForTimeout(600);
      assert.ok(frozen.equals(await shot('still-after')),'explicit motion opt-out changed');
    }
    assert.deepEqual(errors,[]);
    await page.close();
  }
  const fallback = await browser.newPage({baseURL});
  await fallback.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type,...args) {
      if (type === 'webgl2') return null;
      return get.call(this,type,...args);
    };
  });
  await fallback.goto('/#pricing');
  await fallback.locator('#pricing[data-renderer=fallback]').waitFor({timeout:5000});
  await fallback.locator('#pricing .pill').hover();
  await fallback.waitForTimeout(800);
  await fallback.screenshot({path:'review/quote-fallback.png'});
  await fallback.locator('#pricing .pill').click();
  await fallback.waitForURL('**/#contact');
  await fallback.close();
} finally { await browser.close(); }
