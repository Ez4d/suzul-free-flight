/*
 * Launches the Electron desktop app, drives the real window and captures proof screenshots.
 * Run from Source/:
 *   node tools/test-desktop.js                     (dev, node_modules/electron)
 *   node tools/test-desktop.js <path-to-Suzul.exe> (packaged build)
 */
const path = require('path');
const fs = require('fs');
const { _electron: electron } = require('playwright-core');

const TARGET = process.argv[2] || '';
const SHOTS = path.join(__dirname, '..', '..', 'Screenshots');
const RESULT = path.join(__dirname, '..', process.argv[2] ? 'test-results-desktop-packaged.json' : 'test-results-desktop-dev.json');

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const checks = [];
  const check = (name, ok, detail = '') => {
    checks.push({ name, ok: !!ok, detail });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
  };
  const opts = {
    args: TARGET ? ['--windowed'] : ['.', '--windowed'],
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, SUZUL_WINDOWED: '1' },
    timeout: 60000,
  };
  if (TARGET) opts.executablePath = path.resolve(TARGET);
  const app = await electron.launch(opts);
  const page = await app.firstWindow({ timeout: 60000 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  try {
    await page.waitForSelector('#load', { state: 'detached', timeout: 40000 });
    await page.waitForTimeout(1500);
    const info = await app.evaluate(({ app, BrowserWindow, Menu }) => {
      const w = BrowserWindow.getAllWindows()[0];
      return {
        name: app.getName(), version: app.getVersion(), packaged: app.isPackaged,
        bounds: w.getBounds(), maximized: w.isMaximized(), fullscreen: w.isFullScreen(),
        title: w.getTitle(), menu: Menu.getApplicationMenu() === null,
      };
    });
    const dom = await page.evaluate(() => ({
      mode: document.body.dataset.mode, title: document.title, lang: document.documentElement.lang,
      start: document.querySelector('#start').innerText.trim(),
      desktopBridge: window.suzulDesktop && window.suzulDesktop.platform,
      protocol: location.protocol, sw: 'serviceWorker' in navigator ? !!navigator.serviceWorker.controller : false,
    }));
    console.log('window', JSON.stringify(info));
    check('window opens with local game', dom.mode === 'home' && dom.title === 'Suzul · Free Flight', JSON.stringify(dom));
    check('runs from bundled file', dom.protocol === 'file:', dom.protocol);
    check('app identity', info.name === 'Suzul' && info.version === '1.0.0', `${info.name} ${info.version}`);
    check('native menu removed for game input', info.menu === true);
    check('preload bridge available', dom.desktopBridge === 'win32', String(dom.desktopBridge));
    const shotHome = path.join(SHOTS, TARGET ? 'desktop-packaged-home.png' : 'desktop-home.png');
    await page.screenshot({ path: shotHome });

    await page.click('#start');
    await page.waitForFunction(() => document.body.dataset.mode === 'play');
    await page.keyboard.down('KeyW');
    await page.keyboard.down('Space');
    await page.waitForTimeout(3200);
    const flight = await page.evaluate(() => ({ mode: document.body.dataset.mode, speed: +document.querySelector('#v').textContent, alt: +document.querySelector('#alt').textContent, unit: document.querySelector('#stats small').textContent }));
    await page.screenshot({ path: path.join(SHOTS, TARGET ? 'desktop-packaged-gameplay.png' : 'desktop-gameplay.png') });
    await page.keyboard.up('Space');
    await page.keyboard.up('KeyW');
    check('plays in the desktop window', flight.mode === 'play' && flight.speed > 60, JSON.stringify(flight));

    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.body.dataset.mode === 'pause');
    await page.waitForFunction(() => getComputedStyle(document.getElementById('panel')).visibility === 'visible', { timeout: 8000 });
    const pause = await page.evaluate(() => document.querySelector('#pTitle').textContent);
    check('pause works with keyboard', pause === 'Flight paused', pause);

    // F11 fullscreen toggle is handled in Electron's before-input-event; inject it
    // through Electron's own input queue (Playwright's key press uses CDP directly).
    const before = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen());
    await app.evaluate(({ BrowserWindow }) => {
      const wc = BrowserWindow.getAllWindows()[0].webContents;
      wc.sendInputEvent({ type: 'keyDown', keyCode: 'F11' });
      wc.sendInputEvent({ type: 'keyUp', keyCode: 'F11' });
    });
    await page.waitForTimeout(1000);
    const after = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen());
    check('F11 toggles fullscreen', before !== after, `${before} -> ${after}`);
    if (after) {
      await app.evaluate(({ BrowserWindow }) => {
        const wc = BrowserWindow.getAllWindows()[0].webContents;
        wc.sendInputEvent({ type: 'keyDown', keyCode: 'F11' });
        wc.sendInputEvent({ type: 'keyUp', keyCode: 'F11' });
      });
      await page.waitForTimeout(500);
    }

    check('no runtime errors', errors.length === 0, errors.join(' | '));
  } finally {
    await app.close().catch(() => {});
  }
  const ok = checks.every((c) => c.ok);
  fs.writeFileSync(RESULT, JSON.stringify({ ok, packaged: !!TARGET, target: TARGET || 'dev', checks }, null, 2));
  console.log(ok ? `\nALL ${checks.length} DESKTOP CHECKS PASSED` : '\nDESKTOP CHECKS FAILED');
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
