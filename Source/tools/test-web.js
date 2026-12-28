/*
 * End-to-end test for the English web build (desktop + touch layouts + PWA).
 * Run from Source/:  node tools/test-web.js
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const CHROME = process.env.CHROME_PATH;
const WEB = path.join(__dirname, '..', 'web');
const SHOTS = path.join(__dirname, '..', '..', 'Screenshots');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml', '.css': 'text/css; charset=utf-8',
};

function startServer(root) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      try {
        let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        if (rel === '/') rel = '/index.html';
        const file = path.normalize(path.join(root, rel));
        if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
        const data = fs.readFileSync(file);
        res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
        res.end(data);
      } catch (e) {
        res.writeHead(404, { 'Content-Type': 'text/plain' }).end('not found');
      }
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}/index.html` }));
  });
}

const results = { checks: [], errors: [] };
function check(name, ok, detail = '') {
  results.checks.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
  if (!ok) results.errors.push(`${name}: ${detail}`);
}

async function waitVisible(page, selector, timeout = 8000) {
  await page.waitForFunction((sel) => {
    const el = document.querySelector(sel);
    if (!el) return false;
    const cs = getComputedStyle(el);
    return cs.visibility === 'visible' && +cs.opacity > 0.9 && el.getBoundingClientRect().width > 0;
  }, selector, { timeout });
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const { server, url } = await startServer(WEB);
  const browser = await chromium.launch({
    ...(CHROME ? { executablePath: CHROME } : {}),
    headless: true,
    args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  });

  try {
    /* ------------------------------------------------------- desktop --- */
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') pageErrors.push('console: ' + m.text()); });
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForSelector('#load', { state: 'detached', timeout: 30000 });
    await page.waitForTimeout(1200);

    const meta = await page.evaluate(() => ({
      lang: document.documentElement.lang, title: document.title, mode: document.body.dataset.mode,
      kicker: document.querySelector('.kicker').innerText.trim(),
      h1: document.querySelector('h1').innerText.trim(),
      start: document.querySelector('#start').innerText.trim(),
      text: document.body.innerText,
      aria: [...document.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label')).join(' | '),
      titles: [...document.querySelectorAll('.picker button')].map((e) => e.title).join(' | '),
      webgl2: window.WebGL2RenderingContext ? true : false,
    }));
    check('document language is English', meta.lang === 'en', meta.lang);
    check('page title', meta.title === 'Suzul · Free Flight', meta.title);
    check('start menu is active', meta.mode === 'home', meta.mode);
    check('English kicker + brand', meta.kicker === 'FREE FLIGHT' && meta.h1 === 'Süzül', `${meta.kicker} / ${meta.h1}`);
    check('English start button', meta.start === 'Start gliding', meta.start);
    check('no leftover Turkish UI copy', !/Ayarlar|Uçuş|Serbest|Ses\b|Duraklat|Gökyüzü|Hareket|Rüzg|Müzik|Devam|Kapat|Kamera|km\/sa|Gün batım|Alacakaranl|Takip kamera/.test(meta.text + ' ' + meta.aria + ' ' + meta.titles), meta.aria);
    await page.screenshot({ path: path.join(SHOTS, 'web-home-desktop.png') });

    // PWA service worker
    const sw = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return { supported: false };
      const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 6000))]);
      return { supported: true, active: !!reg && !!reg.active, scope: reg && reg.scope };
    });
    check('PWA service worker active', sw.supported && sw.active, JSON.stringify(sw));

    // Start flight
    await page.click('#start');
    await waitVisible(page, '#hud');
    await page.waitForTimeout(500);
    await page.keyboard.down('KeyW');
    await page.keyboard.down('Space');
    await page.waitForTimeout(3200);
    const flight = await page.evaluate(() => ({
      mode: document.body.dataset.mode, speed: +document.querySelector('#v').textContent,
      alt: +document.querySelector('#alt').textContent, jetOn: document.querySelector('#jet').classList.contains('on'),
      compass: [...document.querySelectorAll('#compass b')].map((e) => e.textContent).join(','),
      tip: document.querySelector('#tip').textContent,
      unit: document.querySelector('#stats small').textContent,
    }));
    await page.keyboard.up('Space');
    await page.keyboard.up('KeyW');
    check('flight starts', flight.mode === 'play' && flight.speed > 60 && flight.alt > 5, JSON.stringify(flight));
    check('boost works', flight.jetOn, `jetOn=${flight.jetOn}`);
    check('compass uses English cardinal points', /^(N|NE|E|SE|S|SW|W|NW)(,(N|NE|E|SE|S|SW|W|NW))*$/.test(flight.compass), flight.compass);
    check('HUD speed unit is km/h', flight.unit === 'km/h', flight.unit);
    check('desktop control hint is English', /W A S D \/ Arrows/.test(flight.tip), flight.tip);
    await page.screenshot({ path: path.join(SHOTS, 'web-gameplay-desktop.png') });

    // camera + HUD toggles
    await page.keyboard.press('KeyC');
    await page.waitForTimeout(250);
    const camTip = await page.locator('#tip').innerText();
    check('camera toast English', camTip === 'Close camera', camTip);
    await page.keyboard.press('KeyC');
    await page.keyboard.press('KeyC');
    await page.keyboard.press('KeyH');
    check('HUD hides', await page.evaluate(() => document.querySelector('#hud').classList.contains('clean')));
    await page.keyboard.press('KeyH');

    // Pause
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.body.dataset.mode === 'pause');
    await waitVisible(page, '#panel');
    await page.waitForTimeout(500);
    const pause = await page.evaluate(() => ({
      title: document.querySelector('#pTitle').textContent,
      rows: [...document.querySelectorAll('#card .row')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()),
      resume: document.querySelector('#resume').textContent.trim(),
      resetAria: document.querySelector('#reset').getAttribute('aria-label'),
    }));
    check('pause panel English', pause.title === 'Flight paused' && pause.resume === 'Resume' && pause.resetAria === 'Main menu', JSON.stringify(pause));
    check('settings rows English', ['Sky', 'Motion blur', 'Wind sound', 'Music'].every((t) => pause.rows.some((r) => r.includes(t))), pause.rows.join(' || '));
    await page.screenshot({ path: path.join(SHOTS, 'web-pause-desktop.png') });

    // Back to menu -> settings
    await page.click('#reset');
    await page.waitForFunction(() => document.body.dataset.mode === 'home');
    await waitVisible(page, '#title');
    await page.waitForTimeout(500);
    await page.click('#prefs');
    await page.waitForFunction(() => document.body.dataset.mode === 'prefs');
    await waitVisible(page, '#panel');
    await page.waitForTimeout(500);
    check('settings panel title', (await page.locator('#pTitle').innerText()) === 'Settings');
    await page.screenshot({ path: path.join(SHOTS, 'web-settings-desktop.png') });
    // Toggle music + audio, adjust blur, choose Dusk in the panel
    await page.click('#music');
    await page.click('#audioSwitch');
    await page.locator('#blur').fill('40');
    await page.click('#card [data-flavor="2"]');
    await page.waitForTimeout(300);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('suzul1')));
    check('settings persist', stored && stored.soundtrack === true && stored.sound === false && Math.round(stored.motion * 100) === 40 && stored.flavor === 2, JSON.stringify(stored));
    await page.click('#close');
    await page.waitForFunction(() => document.body.dataset.mode === 'home');
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(SHOTS, 'web-home-dusk.png') });
    // switch back to Sunset for clean screenshots / defaults
    await page.click('.se [data-flavor="0"]');
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SHOTS, 'web-home-sunset.png') });

    check('desktop load has no runtime errors', pageErrors.length === 0, pageErrors.join(' | '));
    await ctx.close();

    /* -------------------------------------------------------- mobile --- */
    const mctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const mp = await mctx.newPage();
    const mErrors = [];
    mp.on('pageerror', (e) => mErrors.push(e.message));
    mp.on('console', (m) => { if (m.type() === 'error') mErrors.push('console: ' + m.text()); });
    await mp.goto(url, { waitUntil: 'load' });
    await mp.waitForSelector('#load', { state: 'detached', timeout: 30000 });
    await mp.waitForTimeout(1000);
    await mp.screenshot({ path: path.join(SHOTS, 'web-home-mobile.png') });
    const mHome = await mp.evaluate(() => ({ mode: document.body.dataset.mode, sw: innerWidth, sh: innerHeight, scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, startRect: (() => { const r = document.querySelector('#start').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })() }));
    check('mobile layout fits viewport', mHome.scrollW <= mHome.sw + 1 && mHome.scrollH <= mHome.sh + 1, JSON.stringify(mHome));
    await mp.tap('#start');
    await waitVisible(mp, '#hud');
    await mp.waitForTimeout(500);
    // drag left side joystick upward/right (pointer events work for mouse too)
    await mp.mouse.move(140, 290);
    await mp.mouse.down();
    await mp.mouse.move(175, 250, { steps: 8 });
    await mp.waitForTimeout(1200);
    const mPlay = await mp.evaluate(() => ({
      mode: document.body.dataset.mode, speed: +document.querySelector('#v').textContent,
      tip: document.querySelector('#tip').textContent, touch: document.body.classList.contains('touch'),
      joy: getComputedStyle(document.querySelector('#joystick')).opacity,
    }));
    check('mobile touch flight active', mPlay.mode === 'play' && mPlay.speed > 20, JSON.stringify(mPlay));
    check('mobile hint English', /Drag to steer/.test(mPlay.tip), mPlay.tip);
    // hold boost button
    await mp.mouse.move(140, 290);
    await mp.mouse.up();
    const jb = await mp.locator('#jet').boundingBox();
    await mp.mouse.move(jb.x + jb.width / 2, jb.y + jb.height / 2);
    await mp.mouse.down();
    await mp.waitForTimeout(1600);
    const mBoost = await mp.evaluate(() => ({ jetOn: document.querySelector('#jet').classList.contains('on'), speed: +document.querySelector('#v').textContent }));
    await mp.screenshot({ path: path.join(SHOTS, 'web-gameplay-mobile.png') });
    await mp.mouse.up();
    check('mobile boost button works', mBoost.jetOn && mBoost.speed > mPlay.speed, JSON.stringify(mBoost));
    // crash-guard: trigger pause via the HUD button
    await mp.tap('#pause');
    await mp.waitForFunction(() => document.body.dataset.mode === 'pause');
    await waitVisible(mp, '#panel');
    await mp.waitForTimeout(600);
    await mp.screenshot({ path: path.join(SHOTS, 'web-pause-mobile.png') });
    const mPause = await mp.evaluate(() => {
      const r = document.querySelector('#card').getBoundingClientRect();
      const b = document.querySelector('#resume').getBoundingClientRect();
      return { fits: r.top >= 0 && r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, card: [r.x, r.y, r.width, r.height], resume: [b.x, b.y, b.width, b.height] };
    });
    check('mobile pause card fits viewport', mPause.fits, JSON.stringify(mPause));
    // portrait phone sanity screenshot
    await mp.tap('#reset');
    await mp.waitForFunction(() => document.body.dataset.mode === 'home');
    await mp.setViewportSize({ width: 390, height: 844 });
    await mp.waitForTimeout(900);
    await mp.screenshot({ path: path.join(SHOTS, 'web-home-portrait.png') });
    const portrait = await mp.evaluate(() => {
      const r = document.querySelector('#start').getBoundingClientRect();
      const h = document.querySelector('h1').getBoundingClientRect();
      return { scrollW: document.documentElement.scrollWidth, sw: innerWidth, start: [r.x, r.y, r.width, r.height], h1: [h.x, h.y, h.width, h.height] };
    });
    check('portrait menu fits', portrait.scrollW <= portrait.sw + 1 && portrait.start[1] + portrait.start[3] < 844, JSON.stringify(portrait));
    check('mobile load has no runtime errors', mErrors.length === 0, mErrors.join(' | '));
    await mctx.close();
  } finally {
    await browser.close();
    server.close();
  }

  results.ok = results.errors.length === 0;
  fs.writeFileSync(path.join(__dirname, '..', 'test-results-web.json'), JSON.stringify(results, null, 2));
  console.log(results.ok ? `\nALL ${results.checks.length} CHECKS PASSED` : `\n${results.errors.length} CHECK(S) FAILED`);
  process.exit(results.ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
