/** Exercise every practice entry using the actual menu, event and input handlers.
 * Skip the expensive scene draw here. check-arcade.mjs covers rendered games.
 * Start Vite first, or set GAME_URL to a production preview with a trailing slash.
 */
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const base = process.env.GAME_URL || 'http://localhost:8000/';
const args = ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'];
if (process.env.HTTPS_PROXY) args.push(`--proxy-server=${process.env.HTTPS_PROXY}`, '--proxy-bypass-list=localhost;127.0.0.1');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  headless: true, args
});

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/src/games/shared/arcade.js*', async route => {
    const response = await route.fetch();
    const source = await response.text();
    assert.ok(source.includes('renderer.render(scene, camera);'));
    await route.fulfill({ response, body: source.replace('renderer.render(scene, camera);', 'void 0;') });
  });
  const panel = page.locator('.arcade-overlay');
  const start = panel.locator('.arcade-primary');
  for (const [year, count] of [[2013, 5], [2014, 5], [2015, 5], [2016, 3]]) {
    for (let index = 0; index < count; index++) {
      await page.goto(new URL(`?gfx=safe#/spel/${year}`, base).href, { waitUntil: 'domcontentloaded' });
      await start.waitFor({ timeout: 90000 });
      await page.locator('#game-loading').waitFor({ state: 'hidden', timeout: 90000 });
      const entries = panel.locator('[data-practice]');
      assert.equal(await entries.count(), count);
      await entries.nth(index).click();
      const title = await panel.locator('h2').textContent();
      assert.match(await panel.locator('.arcade-eyebrow').textContent(), /träning/i);
      await start.click();
      await panel.waitFor({ state: 'hidden' });
      await page.waitForFunction(name => document.querySelector('.arcade-practice .arcade-value')?.textContent === name, title);
      assert.equal(await page.locator('.field-progress:visible, .farm-progress:visible').count(), 0);
      if (year === 2015 && index === 0) {
        // The game clock is capped per frame. Observe accepted shots instead
        // of assuming a fixed amount of wall time covers the rifle cooldown.
        const back = panel.locator('.discipline-back');
        for (let attempt = 0; attempt < 80 && !await back.isVisible(); attempt++) {
          const label = await page.locator('.country-readout').textContent();
          if (/10\s*\/\s*10/.test(label)) break;
          await page.keyboard.press('Space');
          await page.waitForTimeout(500);
        }
        await back.click();
        assert.match(await panel.locator('[data-practice="0"] small').textContent(), /\d+ p/);
        await start.click();
        assert.equal(await page.locator('.arcade-practice').count(), 0);
        await start.click();
        await page.locator('.farm-progress').waitFor();
        assert.equal(await page.locator('.farm-progress .current').textContent(), '1');
      } else {
        await page.keyboard.down('Space');
        await page.waitForTimeout(150);
        await page.keyboard.up('Space');
      }
      await page.locator('#game-close').click();
      await page.locator('#game-stage').waitFor({ state: 'hidden' });
      assert.deepEqual(errors, []);
      console.log(`PASS ${year} · ${title}`);
    }
  }
} finally {
  await browser.close();
}
