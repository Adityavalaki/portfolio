// Smoke test for the cover. Serve the repo on :8123 first; command in docs/TESTING.md.
const assert = require('assert');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist'] });
  const open = async options => {
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options })).newPage();
    page.on('pageerror', e => { throw e; });
    await page.goto('http://127.0.0.1:8123/');
    await page.waitForTimeout(5500);    // intro, launch and entrance are over
    return page;
  };
  const clip = { x: 560, y: 470, width: 170, height: 300 };   // road only, no copy
  const moves = async page => {
    const before = await page.screenshot({ clip });
    await page.waitForTimeout(400);
    return !before.equals(await page.screenshot({ clip }));
  };

  let page = await open({});
  assert(await moves(page), 'the road moves');
  await page.click('.cover__pause');
  await page.waitForTimeout(200);
  assert(!await moves(page), 'the pause button freezes it');
  await page.evaluate(() => document.querySelector('.figures').scrollIntoView({ behavior: 'instant', block: 'center' }));
  await page.waitForTimeout(1500);
  assert.deepStrictEqual(await page.$$eval('.figures__v', els => els.map(e => e.textContent)), ['05', '03', '2023'], 'count-ups end on the real numbers');

  page = await open({ reducedMotion: 'reduce' });
  assert(!await moves(page), 'reduced motion shows a still frame');
  console.log('cover ok');
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
