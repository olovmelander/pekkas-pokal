/** Run against npm run dev or a Pages build using GAME_URL. The archive must
 * work without WebGL, so exercise its data-saving presentation here. */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

const url = process.env.GAME_URL || 'http://localhost:8000/';
const args = ['--no-sandbox', '--disable-gpu'];
if (process.env.HTTPS_PROXY) args.push('--proxy-server=' + process.env.HTTPS_PROXY, '--proxy-bypass-list=localhost;127.0.0.1');
const browser = await chromium.launch({
  args, executablePath: process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
});
const errors = [];
try {
  for (const width of [1280, 390, 320, 768]) {
    const mobile = width < 500;
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 568 : 844 },
      colorScheme: [390, 768].includes(width) ? 'dark' : 'light',
      isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce'
    });
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { get: () => ({ saveData: true }) }));
    const el = selector => page.locator(selector);
    const click = selector => el(selector).click();
    const count = async (selector, n) => {
      await page.waitForFunction(([s, size]) => document.querySelectorAll(s).length === size, [selector, n]);
      assert.equal(await el(selector).count(), n);
    };
    const check = async view => {
      await el('#view-' + view + '.active').waitFor();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(overflow <= 1, view + ' overflow at ' + width + ' by ' + overflow + 'px');
      assert.deepEqual(errors, []);
    };
    const visit = async view => {
      await click('a[data-view="' + view + '"]:visible');
      await check(view);
    };
    const reset = async form => {
      await click(form + ' [type="reset"]');
      await el(form + ' [type="reset"]:disabled').waitFor();
      assert.equal(await el(form + ' input').inputValue(), '');
    };

    await page.goto(url + '#/', { waitUntil: 'domcontentloaded' });
    await el('#loading-screen.hidden').waitFor({ state: 'attached' });
    await page.evaluate(() => document.fonts.ready);
    await check('overview');
    assert.ok(await el('.hero-trophy-fallback').evaluate(img => img.naturalWidth > 0));
    const scheme = () => el('html').getAttribute('data-theme');
    const before = await scheme();
    await click('#theme-toggle');
    assert.notEqual(await scheme(), before);
    await click('#theme-toggle');
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => [...document.fonts].some(f => f.family === 'Fraunces' && f.status === 'loaded')));
    await click('#ticker-next');
    assert.match(await el('#fact-count').textContent(), /^2 /);
    await el('#map-place').selectOption({ label: '2026 · Barcelona' });
    assert.equal(await el('#map-result').getAttribute('href'), '#/ar/2026');
    await click('#to-top');
    await click('#hero-results');
    await check('year');
    const latest = await el('.yp-year').textContent();
    assert.match(latest, /^20\d\d$/);
    await visit('overview');
    await click('#search-open');
    await el('#global-query:focus').waitFor();
    await page.keyboard.press('Escape');
    await el('#site-search').waitFor({ state: 'hidden' });
    await page.keyboard.press('Control+k');
    await el('#global-query').fill('Hagglund');
    await page.keyboard.press('ArrowDown');
    assert.match(await el('#search-hits a:focus').textContent(), /Hägglund/);
    await page.keyboard.press('Enter');
    await check('person');
    assert.match(page.url(), /mikael-hagglund$/);
    await visit('medals');
    const all = await el('#medal-table tbody tr').count();
    const rank = await el('#medal-table tbody tr').filter({ hasText: 'Hägglund' }).locator('.rank-badge').textContent();
    await el('#medal-query').fill('Hagglund');
    await count('#medal-table tbody tr', 1);
    assert.equal(await el('#medal-table .rank-badge').textContent(), rank);
    await el('#medal-query').fill('');
    await count('#medal-table tbody tr', all);
    await click('[data-sort="total"]');
    assert.equal(await el('[data-sort="total"]').getAttribute('aria-sort'), 'descending');
    await visit('history');
    const archiveCount = await el('#timeline article').count();
    await el('#archive-filters input').fill('barcelona');
    await count('#timeline article:not([hidden])', 1);
    assert.equal(await el('#timeline article:visible .tl-year').textContent(), '2026');
    await el('#archive-filters select').selectOption('early');
    await reset('#archive-filters');
    await count('#timeline article:not([hidden])', archiveCount);
    assert.equal(await el('.tl-year').first().textContent(), latest);
    await el('#archive-filters select').selectOption('early');
    assert.equal(await el('.tl-year').first().textContent(), '2011');
    await visit('achievements');
    const unlocked = await el('#ach-grid .ach-card').count();
    await count('#ach-grid .ach-card:not([hidden])', 12);
    await click('#ach-more');
    await count('#ach-grid .ach-card:not([hidden])', 24);
    await el('#award-query').fill('zzzzzzzzz');
    await el('#ach-grid .empty-note').waitFor();
    await click('#award-clear');
    await count('#ach-grid .ach-card', unlocked);
    await click('#search-open');
    await el('#global-query').fill('dubbelmastare');
    await page.keyboard.press('Enter');
    await page.waitForURL(/#\/utmarkelser\//);
    assert.equal(await el('#award-query').inputValue(), 'Dubbelmästare');
    await click('#award-clear');
    await el('#award-rarity').selectOption('legendary');
    assert.ok(await el('#ach-grid .rarity-legendary').count());
    assert.equal(await el('#ach-grid .ach-card:not(.rarity-legendary)').count(), 0);
    await click('[aria-controls="award-people"]');
    await el('#award-people button.badge').first().click();
    assert.ok(await el('.badge-detail').first().textContent());
    await visit('stats');
    if (!await el('#comparison').isVisible()) await click('[aria-controls="comparison"]');
    await count('#comparison tbody tr', all);
    await click('[data-metric="golds"]');
    const golds = await el('#comparison tbody td:nth-child(4)').allTextContents();
    assert.equal(+golds[0], Math.max(...golds.map(Number)));
    await click('#recent-years [data-span="5"]');
    await count('#filter-years .chip.active', 5);
    if (!await el('.filter-options').evaluate(d => d.open)) await click('.filter-options summary');
    await click('[data-p="p1"]');
    await click('[data-p="p3"]');
    await count('#comparison tbody tr', 2);
    assert.equal(await el('#h2h-a').inputValue(), 'p1');
    assert.equal(await el('#h2h-b').inputValue(), 'p3');
    await click('#show-duel');
    assert.ok(await el('#h2h-card:focus').count());
    await click('#filter-reset');
    await click('[data-p="p13"]');
    await click('#recent-years [data-span="3"]');
    await el('#stats-empty').waitFor();
    assert.equal(await el('#selection-charts').isVisible(), false);
    await click('#filter-reset');
    await click('[aria-controls="competitor-grid"]');
    await count('#competitor-grid .ccard', all);
    await visit('songs');
    const songCount = await el('.song-chip').count();
    await el('#song-filters input').fill('2026');
    const filtered = el('.song-chip:visible');
    assert.ok(await filtered.count() < songCount);
    const song = await filtered.last().getAttribute('data-song');
    await filtered.last().click();
    assert.equal(new URL(page.url()).hash, '#/sangbok/' + song);
    const size = () => el('.song-line span').first().evaluate(s => parseFloat(getComputedStyle(s).fontSize));
    const small = await size();
    await click('#text-larger');
    await page.waitForFunction(oldSize => {
      const line = document.querySelector('.song-line span');
      return parseFloat(getComputedStyle(line).fontSize) > oldSize;
    }, small);
    await reset('#song-filters');
    await visit('games');
    const games = await el('.game-card.playable').count();
    await click('[data-category="cup"]');
    await count('.game-card:not([hidden])', 4);
    await click('[data-category="studio"]');
    await count('.game-card:not([hidden])', 2);
    await el('#games-filters input').fill('Barcelona');
    await count('.game-card:not([hidden])', 1);
    assert.equal(await el('#game-surprise').isEnabled(), false);
    await el('#games-filters input').fill('zzzzzz');
    await count('.game-card:not([hidden])', 0);
    await reset('#games-filters');
    await count('.game-card:not([hidden])', games);
    assert.equal(await el('#game-surprise').isEnabled(), true);
    await check('games');
    await page.close();
    console.log('PASS', width, 'px · search, navigation, themes, filters, comparisons, songbook and', games, 'games');
  }
} finally {
  await browser.close();
}
