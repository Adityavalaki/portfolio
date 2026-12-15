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
    await page.waitForTimeout(5500);    // intro, launch and entrance are over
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
  const revealed = () => page.$eval('#suit', el => el.classList.contains('is-open'));
  assert(!await revealed(), 'the helmet is on at rest');
  await page.mouse.move(suit.x + suit.width / 2, suit.y + suit.height / 3, { steps: 5 });
  await page.waitForTimeout(900);
  assert(await revealed(), 'hovering opens the helmet');
  await page.mouse.move(5, 5);
  await page.waitForTimeout(2500);
  assert(!await revealed(), 'the helmet comes back after the pointer leaves');

  const flag = () => page.$eval('.flag', el => el.dataset.flag);
  await page.mouse.move(700, 500);
  for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 50); await page.waitForTimeout(100); }
  assert.strictEqual(await flag(), 'green', 'green while scrolling at reading speed');
  await page.waitForTimeout(2500);
  assert.strictEqual(await flag(), 'vsc', 'VSC after stopping');
  for (let i = 0; i < 10; i++) { await page.mouse.wheel(0, 400); await page.waitForTimeout(80); }
  assert.strictEqual(await flag(), 'blue', 'blue when the car is left behind');
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await page.waitForTimeout(6000);
  assert.strictEqual(await flag(), 'finish', 'chequered flag at the end');

  await page.evaluate(() => document.querySelector('.stage').scrollIntoView({ behavior: 'instant', block: 'center' }));
  await page.waitForTimeout(1500);
  for (const part of ['languages', 'ml', 'bi', 'web', 'tools', 'soft']) {
    const pin = await (await page.$(`.stage__pin[data-part=${part}]`)).boundingBox();
    await page.mouse.move(pin.x + pin.width / 2, pin.y + pin.height / 2);
    await page.waitForTimeout(250);
    assert(await page.$eval(`.tech__row[data-part=${part}]`, el => el.classList.contains('is-hot')), `${part}: its row lights up`);
    const title = await page.$eval(`.tech__row[data-part=${part}] .tech__part`, el => el.firstChild.textContent);
    assert.strictEqual(await page.$eval('.radio.is-on b', el => el.textContent), title, `${part}: the radio names it`);
  }

  page = await open({ reducedMotion: 'reduce' });
  assert(!await moves(page), 'reduced motion shows a still frame');
  console.log('cover ok');
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
