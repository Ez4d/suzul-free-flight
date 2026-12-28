/*
 * Generates every icon / store graphic used by the web, desktop and Android builds.
 * Run from Source/:  node tools/make-icons.js
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const pngToIco = require('png-to-ico').default;

const ROOT = path.resolve(__dirname, '..');
const WEB_ICONS = path.join(ROOT, 'web', 'icons');
const DESKTOP = path.join(ROOT, 'desktop', 'assets');
const ANDROID_RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
const PREVIEW = path.join(ROOT, '..', 'Screenshots');

const DEFS = `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2=".72" y2="1">
      <stop offset="0" stop-color="#125d96"/>
      <stop offset=".46" stop-color="#4fa6cb"/>
      <stop offset=".78" stop-color="#f6ac74"/>
      <stop offset="1" stop-color="#ffc177"/>
    </linearGradient>
    <radialGradient id="glow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#ffe9b6" stop-opacity=".95"/>
      <stop offset=".35" stop-color="#ffd18a" stop-opacity=".55"/>
      <stop offset="1" stop-color="#ffb36a" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="wingTop" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="1" stop-color="#fff1d9"/>
    </linearGradient>
    <linearGradient id="wingLow" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffe8c2"/>
      <stop offset="1" stop-color="#ffc98d"/>
    </linearGradient>
    <linearGradient id="hillA" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#23748c"/>
      <stop offset="1" stop-color="#134b69"/>
    </linearGradient>
    <linearGradient id="hillB" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#17566f"/>
      <stop offset="1" stop-color="#0b3550"/>
    </linearGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="22" stdDeviation="22" flood-color="#0a2f4a" flood-opacity=".32"/>
    </filter>
    <clipPath id="squircle">
      <rect x="0" y="0" width="1024" height="1024" rx="228" ry="228"/>
    </clipPath>
  </defs>`;

// Everything behind the plane on a 1024x1024 artboard, full bleed.
const BACKDROP = `
  <rect width="1024" height="1024" fill="url(#sky)"/>
  <circle cx="704" cy="336" r="300" fill="url(#glow)"/>
  <circle cx="704" cy="336" r="98" fill="#fff3d2"/>
  <circle cx="704" cy="336" r="98" fill="none" stroke="#fff8e4" stroke-opacity=".55" stroke-width="10"/>
  <!-- soft clouds -->
  <g fill="#ffffff" opacity=".2">
    <ellipse cx="188" cy="232" rx="124" ry="34"/>
    <ellipse cx="262" cy="204" rx="72" ry="30"/>
    <ellipse cx="548" cy="158" rx="110" ry="24"/>
    <ellipse cx="878" cy="512" rx="150" ry="28"/>
    <ellipse cx="96" cy="614" rx="140" ry="28"/>
  </g>
  <!-- distant islands -->
  <path d="M0 772 C150 700 286 712 430 768 C584 828 688 770 812 726 C892 698 968 692 1024 696 L1024 1024 L0 1024 Z" fill="url(#hillA)" opacity=".92"/>
  <path d="M0 866 C188 792 372 856 574 890 C738 918 886 850 1024 820 L1024 1024 L0 1024 Z" fill="url(#hillB)"/>
  <!-- tiny pine silhouettes for depth -->
  <g fill="#0b3a53" opacity=".9">
    <path d="M118 852 l26 -66 l26 66 z M150 862 l34 -84 l34 84 z M214 870 l22 -54 l22 54 z M804 848 l24 -60 l24 60 z M854 838 l30 -74 l30 74 z M910 820 l22 -54 l22 54 z"/>
  </g>`;

// The paper plane on its 1024 artboard coordinates.
const PLANE = `
  <g id="plane" filter="url(#soft)">
    <!-- warm lower wing -->
    <path d="M812 218 L452 566 L656 846 Z" fill="url(#wingLow)"/>
    <!-- bright upper wing -->
    <path d="M812 218 L176 520 L452 566 Z" fill="url(#wingTop)"/>
    <!-- folded crease -->
    <path d="M812 218 L452 566 L506 576 Z" fill="#e9ae6c" opacity=".82"/>
    <!-- racing stripes like the in-game plane -->
    <path d="M258 488 L430 562 L396 572 L224 504 Z" fill="#ff6433"/>
    <path d="M614 756 L654 844 L680 822 L646 716 Z" fill="#ff6433"/>
    <path d="M812 218 L176 520 L452 566 Z" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="3" stroke-linejoin="round"/>
  </g>`;

function svgRounded({ size = 1024, scale = 0.86, bleed = false } = {}) {
  const p = `translate(512 512) scale(${scale}) translate(-498 -516)`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
    ${DEFS}
    <g ${bleed ? '' : 'clip-path="url(#squircle)"'}>
      ${BACKDROP}
      <g transform="${p}">${PLANE}</g>
      ${bleed ? '' : `<rect x="6" y="6" width="1012" height="1012" rx="224" ry="224" fill="none" stroke="#ffffff" stroke-opacity=".24" stroke-width="12"/>`}
    </g>
  </svg>`;
}

// Full-bleed artboard used for maskable PWA icon and Apple touch icon.
function svgBleed(scale = 0.74) {
  const p = `translate(512 518) scale(${scale}) translate(-498 -516)`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    ${DEFS}
    ${BACKDROP}
    <g transform="${p}">${PLANE}</g>
  </svg>`;
}

// Android adaptive icon layers: 432x432 artboard (108dp @ xxxhdpi), key art in the 66dp safe circle.
function svgAdaptiveBg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="432" height="432" viewBox="0 0 1024 1024">${DEFS}${BACKDROP}</svg>`;
}
function svgAdaptiveFg() {
  const p = `translate(216 214) scale(0.405) translate(-498 -516)`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="432" height="432" viewBox="0 0 432 432">
    ${DEFS}
    <g transform="${p}">
      <g opacity=".55" fill="none" stroke="#fff4dc" stroke-linecap="round">
        <path d="M206 640 C 120 664 226 728 150 786" stroke-width="13"/>
        <path d="M262 704 C 186 742 278 786 210 842" stroke-width="9" opacity=".7"/>
      </g>
      ${PLANE}
    </g>
  </svg>`;
}

async function png(svg, file, size) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await sharp(Buffer.from(svg)).resize(size, size, { fit: 'fill' }).png({ compressionLevel: 9 }).toFile(file);
}

(async () => {
  await fs.promises.mkdir(WEB_ICONS, { recursive: true });
  await fs.promises.mkdir(DESKTOP, { recursive: true });
  await fs.promises.mkdir(PREVIEW, { recursive: true });

  const rounded = svgRounded();
  await png(rounded, path.join(PREVIEW, 'icon-1024.png'), 1024);
  await png(rounded, path.join(WEB_ICONS, 'icon-192.png'), 192);
  await png(rounded, path.join(WEB_ICONS, 'icon-512.png'), 512);
  await png(rounded, path.join(WEB_ICONS, 'favicon-32.png'), 32);
  await png(svgBleed(0.7), path.join(WEB_ICONS, 'icon-maskable-512.png'), 512);
  await png(svgBleed(0.78), path.join(WEB_ICONS, 'apple-touch-icon.png'), 180);
  await png(svgBleed(0.78), path.join(WEB_ICONS, 'og-image.png'), 1200);

  await png(rounded, path.join(DESKTOP, 'icon.png'), 512);
  await png(rounded, path.join(DESKTOP, 'icon-256.png'), 256);
  await png(rounded, path.join(DESKTOP, 'icon-64.png'), 64);
  const ico = await pngToIco(path.join(DESKTOP, 'icon.png'));
  fs.writeFileSync(path.join(DESKTOP, 'icon.ico'), ico);

  // Android legacy + adaptive icons
  const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  const legacyRounded = svgRounded({ scale: 0.9 });
  for (const [d, mult] of Object.entries(densities)) {
    const dir = path.join(ANDROID_RES, `mipmap-${d}`);
    await png(legacyRounded, path.join(dir, 'ic_launcher.png'), Math.round(48 * mult));
    await png(legacyRounded, path.join(dir, 'ic_launcher_round.png'), Math.round(48 * mult));
    await png(svgAdaptiveBg(), path.join(dir, 'ic_launcher_background.png'), Math.round(108 * mult));
    await png(svgAdaptiveFg(), path.join(dir, 'ic_launcher_foreground.png'), Math.round(108 * mult));
  }
  console.log('Icons written to web/icons, desktop/assets, android mipmaps and Screenshots/icon-1024.png');
})();
