// Smoke test for the cover. Serve the repo on :8123 first; command in docs/TESTING.md.
const assert = require('assert');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist'] });
  const open = async options => {
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options })).newPage();
    page.on('pageerror', e => { throw e; });
    await page.addInitScript(() => { // a still road means no draw calls; screenshots alone differ by dithering
      const gl = WebGL2RenderingContext.prototype, draw = gl.drawElementsInstanced;
      window.draws = 0;
      gl.drawElementsInstanced = function (...a) { window.draws++; return draw.apply(this, a); };
    });
    await page.goto('http://127.0.0.1:8123/');
    await page.waitForTimeout(8500);    // intro, launch, dressing and the first glimpse are over
    return page;
  };
  const clip = { x: 560, y: 470, width: 170, height: 300 };   // road only, no copy
  const moves = async page => {
    const before = await page.screenshot({ clip });
    const drawn = await page.evaluate(() => window.draws);
    await page.waitForTimeout(400);
    return await page.evaluate(() => window.draws) > drawn && !before.equals(await page.screenshot({ clip }));
  };

  let page = await open({});
  assert(await moves(page), 'the road moves');
  await page.click('.cover .road__pause');
  await page.waitForTimeout(200);
  assert(!await moves(page), 'the pause button freezes it');
  await page.evaluate(() => document.querySelector('.figures').scrollIntoView({ behavior: 'instant', block: 'center' }));
  await page.waitForTimeout(1500);
  assert.deepStrictEqual(await page.$$eval('.figures__v', els => els.map(e => e.textContent)), ['05', '03', '2023'], 'count-ups end on the real numbers');

  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  const suit = await (await page.$('#suit')).boundingBox();
  const radius = () => page.$eval('#suit', el => parseFloat(getComputedStyle(el).getPropertyValue('--r')) || 0);
  assert.strictEqual(await radius(), 0, 'the suit and helmet are on at rest');
  await page.mouse.move(suit.x + suit.width / 2, suit.y + suit.height / 3, { steps: 5 });
  await page.waitForTimeout(700);
  assert(await radius() > suit.width * 0.15, 'hovering opens the lens on the photo');
  await page.mouse.move(5, 5);
  await page.waitForTimeout(900);
  assert.strictEqual(await radius(), 0, 'leaving closes it');

  const car = () => page.$eval('.circuit__car', el => el.getAttribute('transform'));
  const parked = await car();
  await page.evaluate(() => scrollTo({ top: 3000, behavior: 'instant' }));
  await page.waitForTimeout(1500);
  assert.notStrictEqual(await car(), parked, 'the car follows the scroll');

  page = await open({ reducedMotion: 'reduce' });
  assert(!await moves(page), 'reduced motion shows a still frame');
  console.log('cover ok');
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
