/*
 * Validates the payload the Android APK ships (Source/web inside a WebView-like origin).
 *
 * MainActivity serves the bundled www/ assets under the virtual https origin
 * https://appassets.androidplatform.net. This test reproduces that origin in Chromium:
 *   - local HTTPS server (self-signed) that serves ONLY files from Source/web
 *   - host-resolver rule mapping appassets.androidplatform.net -> 127.0.0.1:<port>
 *   - Chromium flags matching a modern Android WebView (SwiftShader WebGL, touch, mobile viewport)
 * and then exercises the JavaScript handshake MainActivity relies on:
 *   window.handleBack()  (Android back button) and window.pauseFlight() (Activity onPause).
 *
 * Run from Source/:  node tools/test-android-webview.js
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const https = require('https');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright-core');

const WEB = path.join(__dirname, '..', 'web');
const RESULT = path.join(__dirname, '..', 'test-results-android-webview.json');
const CHROME = process.env.CHROME_PATH || 'C:\\Users\\yusuf\\AppData\\Local\\hermes\\tools\\chromium-1254\\chrome-win64\\chrome.exe';
const OPENSSL = 'C:\\Program Files\\Git\\usr\\bin\\openssl.exe';
const HOST = 'appassets.androidplatform.net';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
};

function startAssetServer() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'suzul-tls-'));
  const key = path.join(tmp, 'key.pem');
  const cert = path.join(tmp, 'cert.pem');
  const gen = spawnSync(OPENSSL, [
    'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2',
    '-keyout', key, '-out', cert,
    '-subj', `/CN=${HOST}`, '-addext', `subjectAltName=DNS:${HOST}`,
  ], { encoding: 'utf8' });
  if (gen.status !== 0) throw new Error('openssl failed: ' + gen.stderr);

  return new Promise((resolve) => {
    const server = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (req, res) => {
      const url = new URL(req.url, `https://${HOST}`);
      let rel = decodeURIComponent(url.pathname);
      if (rel === '/' || rel === '') rel = '/index.html';
      const file = path.normalize(path.join(WEB, rel));
      const headers = { 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' };
      if (!file.startsWith(WEB + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        res.writeHead(404, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      const body = req.method === 'HEAD' ? Buffer.alloc(0) : fs.readFileSync(file);
      res.writeHead(200, { ...headers, 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      res.end(body);
    });
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      resolve({
        server, port,
        cleanup: () => fs.rmSync(tmp, { recursive: true, force: true }),
      });
    });
  });
}

(async () => {
  const checks = [];
  const check = (name, ok, detail = '') => {
    checks.push({ name, ok: !!ok, detail });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
  };
  const { server, port, cleanup } = await startAssetServer();
  const startUrl = `https://${HOST}:${port}/index.html`;
  const browser = await chromium.launch({
    executablePath: CHROME,
    args: [
      '--no-sandbox',
      '--ignore-certificate-errors',
      `--host-resolver-rules=MAP ${HOST} 127.0.0.1:${port}`,
      '--ignore-gpu-blocklist', '--enable-webgl',
      '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: 844, height: 390 },
    screen: { width: 844, height: 390 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.0.0 Mobile Safari/537.36 SuzulAndroid/1.0.0',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url()));
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));

  try {
    await page.goto(startUrl, { waitUntil: 'load', timeout: 60000 });
    await page.waitForSelector('#load', { state: 'detached', timeout: 40000 });
    await page.waitForTimeout(1200);

    const env = await page.evaluate(async () => {
      const regs = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistrations() : [];
      return {
        href: location.href, protocol: location.protocol, host: location.hostname,
        wrapped: document.documentElement.classList.contains('wrapped'),
        swRegistrations: regs.length,
        mode: document.body.dataset.mode, lang: document.documentElement.lang,
        start: document.querySelector('#start').innerText.trim(),
        handleBack: typeof window.handleBack, pauseFlight: typeof window.pauseFlight,
        title: document.title,
      };
    });
    console.log('origin', JSON.stringify(env));
    check('served from virtual asset origin', env.protocol === 'https:' && env.host === HOST, `${env.protocol}//${env.host}`);
    check('wrapper mode active (no PWA service worker on asset origin)', env.wrapped === true && env.swRegistrations === 0, `wrapped=${env.wrapped} sw=${env.swRegistrations}`);
    check('English home screen renders in mobile WebView', env.mode === 'home' && env.lang === 'en' && env.start === 'Start gliding' && env.title === 'Suzul · Free Flight', JSON.stringify({ mode: env.mode, start: env.start, title: env.title }));
    check('native bridge hooks exist', env.handleBack === 'function' && env.pauseFlight === 'function', `handleBack=${env.handleBack} pauseFlight=${env.pauseFlight}`);
    check('no external network requests', requests.every((u) => u.startsWith(`https://${HOST}:${port}/`)), `${requests.length} requests, all local assets`);

    // Android back on the main menu -> MainActivity finishes the activity.
    const backHome = await page.evaluate(() => window.handleBack());
    check('back on home exits app', backHome === 'exit' && (await page.evaluate(() => document.body.dataset.mode)) === 'home', String(backHome));

    // Settings screen: back closes the panel.
    await page.tap('#prefs');
    await page.waitForFunction(() => document.body.dataset.mode === 'prefs');
    const backPrefs = await page.evaluate(() => window.handleBack());
    await page.waitForFunction(() => document.body.dataset.mode === 'home');
    check('back in Settings closes the panel', backPrefs === 'resumed', `${backPrefs} -> home`);

    // Start flight by tapping the primary button (touch).
    await page.tap('#start');
    await page.waitForFunction(() => document.body.dataset.mode === 'play');
    await page.waitForTimeout(2500);
    const flying = await page.evaluate(() => ({ mode: document.body.dataset.mode, speed: +document.querySelector('#v').textContent, unit: document.querySelector('#stats small').textContent }));
    check('touch flight runs at the asset origin', flying.mode === 'play' && flying.speed > 30 && flying.unit === 'km/h', JSON.stringify(flying));

    // Activity.onPause() -> MainActivity evaluates window.pauseFlight().
    await page.evaluate(() => window.pauseFlight());
    await page.waitForFunction(() => document.body.dataset.mode === 'pause');
    await page.waitForFunction(() => getComputedStyle(document.getElementById('panel')).visibility === 'visible', { timeout: 8000 });
    const paused = await page.evaluate(() => ({ mode: document.body.dataset.mode, title: document.querySelector('#pTitle').textContent }));
    check('onPause hook pauses the flight and shows the pause card', paused.mode === 'pause' && paused.title === 'Flight paused', JSON.stringify(paused));

    // Back while paused -> resume.
    const backPaused = await page.evaluate(() => window.handleBack());
    await page.waitForFunction(() => document.body.dataset.mode === 'play');
    check('back while paused resumes flight', backPaused === 'resumed', `${backPaused} -> play`);

    // Back while playing -> pause.
    await page.waitForTimeout(600);
    const backPlay = await page.evaluate(() => window.handleBack());
    await page.waitForFunction(() => document.body.dataset.mode === 'pause');
    check('back while flying pauses flight', backPlay === 'paused', `${backPlay} -> pause`);

    // Main menu button on the pause card returns to the menu, where back exits.
    await page.waitForFunction(() => getComputedStyle(document.getElementById('panel')).visibility === 'visible', { timeout: 8000 });
    await page.tap('#reset');
    await page.waitForFunction(() => document.body.dataset.mode === 'home');
    const backAgain = await page.evaluate(() => window.handleBack());
    check('main menu button + back exits cleanly', backAgain === 'exit', String(backAgain));

    check('no runtime errors in the WebView-origin session', errors.length === 0, errors.join(' | '));
  } catch (e) {
    errors.push(String(e && e.stack ? e.stack : e));
    check('test completed without exceptions', false, String(e));
  } finally {
    await browser.close().catch(() => {});
    server.close();
    cleanup();
  }

  const ok = checks.every((c) => c.ok);
  fs.writeFileSync(RESULT, JSON.stringify({ ok, origin: `https://${HOST} (emulated in Chromium, NOT a physical Android device)`, checks, errors }, null, 2));
  console.log(ok ? `\nALL ${checks.length} ANDROID-WEBVIEW-ORIGIN CHECKS PASSED` : '\nANDROID-WEBVIEW-ORIGIN CHECKS FAILED');
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
