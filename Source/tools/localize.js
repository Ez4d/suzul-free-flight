/*
 * Localises the original Süzül.html (Turkish) into the English master build.
 * Run from Source/:  node tools/localize.js <source.html> [output.html]
 */
const fs = require('fs');
const path = require('path');

const SRC = process.argv[2] ? path.resolve(process.argv[2]) : null;
const OUT = process.argv[3] || path.resolve(__dirname, '..', 'web', 'index.html');

if (!SRC) {
  console.error('Usage: node tools/localize.js <source.html> [output.html]');
  process.exit(2);
}

let html = fs.readFileSync(SRC, 'utf8');
let changes = 0;

function rep(from, to, label = from.slice(0, 48)) {
  const first = html.indexOf(from);
  if (first === -1) throw new Error(`Localise: text not found -> ${label}`);
  if (html.indexOf(from, first + 1) !== -1) throw new Error(`Localise: text not unique -> ${label}`);
  html = html.slice(0, first) + to + html.slice(first + from.length);
  changes++;
}

/* ---------------------------------------------------------------- head --- */
rep(
  '<!doctype html><html lang="tr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,viewport-fit=cover,user-scalable=no"><meta name="theme-color" content="#3279a6"><title>Süzül · Serbest uçuş</title>',
  `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,viewport-fit=cover,user-scalable=no">
<meta name="theme-color" content="#3279a6">
<meta name="description" content="Suzul is a relaxing open-world paper plane game. Drift over islands, chase the sunset and glide through the clouds.">
<meta name="application-name" content="Suzul">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Suzul">
<meta property="og:title" content="Suzul · Free Flight">
<meta property="og:description" content="A relaxing open-world paper plane game. No rules, just glide.">
<meta property="og:type" content="website">
<title>Suzul · Free Flight</title>
<link rel="manifest" href="./manifest.webmanifest">
<link rel="icon" type="image/png" sizes="32x32" href="./icons/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="./icons/icon-192.png">
<link rel="apple-touch-icon" href="./icons/apple-touch-icon.png">`,
  'head metadata'
);

/* ------------------------------------------------------------ error copy --- */
rep(
  "window.onerror=function(m){let e=document.getElementById('load');if(e)e.textContent='Oyun başlatılamadı. WebGL 2 destekleyen bir tarayıcıda tekrar dene.'};",
  "window.onerror=function(m){let e=document.getElementById('load');if(e)e.textContent=\"Suzul couldn't start. Please open it in a browser with WebGL 2 support and try again.\"};",
  'WebGL fallback message'
);

/* ------------------------------------------------------------------ menu --- */
rep('<button class="round glass" id="sound" aria-label="Ses"', '<button class="round glass" id="sound" aria-label="Sound"', 'sound aria');
rep('<button class="round glass" id="prefs" aria-label="Ayarlar"', '<button class="round glass" id="prefs" aria-label="Settings"', 'settings aria');
rep('<div class="kicker"><i></i>SERBEST UÇUŞ</div><h1>Süzül</h1><button class="primary" id="start">Uçuşa başla <svg',
    '<div class="kicker"><i></i>FREE FLIGHT</div><h1>Süzül</h1><button class="primary" id="start">Start gliding <svg', 'menu hero copy');

/* ------------------------------------------------------------------- hud --- */
rep('<button id="pause" class="round glass" aria-label="Duraklat"', '<button id="pause" class="round glass" aria-label="Pause"', 'pause aria');
rep('<button id="hide" class="round glass" aria-label="Göstergeleri gizle veya göster"', '<button id="hide" class="round glass" aria-label="Hide or show HUD"', 'hide HUD aria');
rep('<button id="camera" class="round glass" aria-label="Kamera değiştir"', '<button id="camera" class="round glass" aria-label="Change camera"', 'camera aria');
rep('<small>km/sa</small>', '<small>km/h</small>', 'speed unit');
rep('<button id="jet" aria-label="Hızlanmak için basılı tut"', '<button id="jet" aria-label="Hold to boost"', 'boost aria');

/* ----------------------------------------------------------------- panel --- */
rep('<h2 id="pTitle">Ayarlar</h2>', '<h2 id="pTitle">Settings</h2>', 'panel heading');
rep('<button class="round" id="close" aria-label="Kapat"', '<button class="round" id="close" aria-label="Close"', 'close aria');
rep('<span data-icon="sunset">Gökyüzü</span>', '<span data-icon="sunset">Sky</span>', 'sky label');
rep('<span data-icon="fast">Hareket bulanıklığı</span><input aria-label="Hareket bulanıklığı"', '<span data-icon="fast">Motion blur</span><input aria-label="Motion blur"', 'motion blur');
rep('<span data-icon="volume">Rüzgâr sesi</span><button aria-label="Rüzgâr sesi"', '<span data-icon="volume">Wind sound</span><button aria-label="Wind sound"', 'wind sound');
rep('<span data-icon="song">Müzik</span><button aria-label="Müzik"', '<span data-icon="song">Music</span><button aria-label="Music"', 'music');
rep('<button class="round" id="reset" data-icon="home" aria-label="Ana menü"></button><button class="primary" id="resume">Devam et</button>',
    '<button class="round" id="reset" data-icon="home" aria-label="Main menu"></button><button class="primary" id="resume">Resume</button>', 'panel buttons');

/* ------------------------------------------------------- in-game strings --- */
rep('e.title=["G\\xFCn bat\\u0131m\\u0131","G\\xFCnd\\xFCz","Alacakaranl\\u0131k"][t]',
    'e.title=["Sunset","Day","Dusk"][t]', 'sky picker titles');
rep('At("pTitle").textContent=i==="prefs"?"Ayarlar":"U\\xE7u\\u015F duraklat\\u0131ld\\u0131"',
    'At("pTitle").textContent=i==="prefs"?"Settings":"Flight paused"', 'panel title');
rep('n0?"Y\\xF6n vermek i\\xE7in s\\xFCr\\xFCkle  \\xB7  H\\u0131zlanmak i\\xE7in sa\\u011F tu\\u015Fu bas\\u0131l\\u0131 tut":"W A S D  /  Ok tu\\u015Flar\\u0131  \\xB7  Bo\\u015Fluk ile h\\u0131zlan"',
    'n0?"Drag to steer  ·  Hold boost to speed up":"W A S D / Arrows  ·  Space to boost"', 'control hints');
rep('["Takip kameras\\u0131","Yak\\u0131n kamera","Birinci \\u015Fah\\u0131s"][dn]',
    '["Chase camera","Close camera","First person"][dn]', 'camera names');
rep('["K","KD","D","GD","G","GB","B","KB"][r/9]',
    '["N","NE","E","SE","S","SW","W","NW"][r/9]', 'compass points');

/* -------------------------------------------- native Android back helper --- */
rep('window.pauseFlight=ps;function Pl()',
    'window.pauseFlight=ps;window.handleBack=function(){let m=document.body.dataset.mode;if(m==="play"){ps();return"paused"}if(m==="pause"||m==="prefs"){At("close").click();return"resumed"}return"exit"};function Pl()', 'Android back helper');

/* --------------------------------------------------------------- noscript --- */
rep('<div id="load">', '<noscript><div style="position:fixed;inset:0;z-index:50;display:grid;place-items:center;background:#195994;padding:24px;text-align:center;font:600 18px/1.5 system-ui,sans-serif;color:#fff">Suzul needs JavaScript to fly. Please enable JavaScript and reload this page.</div></noscript>\n<div id="load">', 'noscript notice');

/* --------------------------------------------- offline & PWA bootstrap --- */
const pwa = `
<script>
/* Progressive web app: offline cache + install support (skipped inside desktop / Android wrappers). */
(() => {
  const standalone = location.protocol === 'file:' || location.hostname === 'appassets.androidplatform.net';
  if (standalone) { document.documentElement.classList.add('wrapped'); return; }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
})();
</script>
`;
rep('</script>\n<!-- The MIT License', '</script>\n' + pwa + '<!-- The MIT License', 'PWA bootstrap');

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, html, 'utf8');
console.log(`Localised ${changes} blocks -> ${OUT} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);
