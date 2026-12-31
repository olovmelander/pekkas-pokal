/** Export the link preview and launch icons using the same artwork as the app.
 * Run against npm run dev with node scripts/render-brand.mjs. No runtime job. */
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';

const base = process.env.GAME_URL || 'http://localhost:8000/';
const args = ['--no-sandbox', '--disable-gpu'];
if (process.env.HTTPS_PROXY) args.push('--proxy-server=' + process.env.HTTPS_PROXY, '--proxy-bypass-list=localhost;127.0.0.1');
const browser = await chromium.launch({
  args, executablePath: process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const template = `<!doctype html><html lang="sv"><head>
    <base href="${base}"><link rel="stylesheet" href="src/styles/fonts.css">
    <style>
      * { margin: 0; box-sizing: border-box }
      body { color: #fff9e8; font: 520 30px 'Schibsted Grotesk'; }
      section { position: relative; overflow: hidden; width: 100vw; height: 100vh; }
      #cover { padding: 66px 76px; background: linear-gradient(90deg, #041e1cf9, #072521e8 28%, #08252140 62%, transparent 85%), url(brand/hoga-kusten.webp) 50% 50% / cover; }
      #top { display: flex; align-items: center; gap: 23px; color: #ffda8b; text-transform: uppercase; font: 20px 'JetBrains Mono'; letter-spacing: 4px; }
      #top img { width: 82px; }
      h1 { margin: 54px 0 42px -6px; font: 450 140px/.92 'Fraunces'; letter-spacing: -.042em; }
      h1 i { font-weight: 380; color: #ffda8b; }
      p { font-size: 26px; }
      #cup { position: absolute; width: 620px; right: 12px; top: 2px; filter: drop-shadow(0 26px 23px #12201db3); }
      #icon { display: grid; place-items: center; background: radial-gradient(ellipse at 38% 27%, #1a594a, #072421 85%); }
      #icon::before { content: ''; position: absolute; inset: 5%; border-radius: 50%; border: .48vw solid #facc7380; outline: .24vw solid #ffe7b470; outline-offset: -2vw; }
      #icon img { width: 66%; height: 40vw; object-fit: cover; object-position: center top; }
      @media (max-width: 90px) {
        #icon::before { display: none; }
        #icon img { width: 90%; height: 54vw; }
      }
    </style>
    </head><body>
      <section id="cover">
        <div id="top"><img src="brand/mark.png">Sedan 2011</div>
        <h1>Pekkas<br><i>Pokal</i></h1>
        <p>Den årliga tävlingen mellan vänner</p>
        <img id="cup" src="brand/trophy.webp">
      </section>
      <section id="icon"><img src="logo-pekkas-pokal.png"></section>
    </body></html>`;
  await page.route(base, route => route.fulfill({ contentType: 'text/html', body: template }));
  await page.goto(base);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(img => img.decode()));
    const bg = new Image();
    bg.src = 'brand/hoga-kusten.webp';
    await bg.decode();
    if (![...document.fonts].some(font => font.family === 'Fraunces' && font.status === 'loaded')) {
      throw new Error('Display font unavailable');
    }
  });
  await page.locator('#cover').screenshot({ path: 'public/og-image.png' });
  await page.locator('#cover').evaluate(el => el.remove());
  for (const [name, size] of [['icon-512', 512], ['icon-192', 192], ['apple-touch-icon', 180], ['favicon', 64]]) {
    await page.setViewportSize({ width: size, height: size });
    await page.locator('#icon').screenshot({ path: 'public/' + name + '.png' });
  }
} finally {
  await browser.close();
}
