#!/usr/bin/env node
'use strict';

/**
 * One-shot release pipeline: Web -> PC (installer + portable) -> Android APK.
 * Outputs land in the delivery folders next to Source/:  Web/, PC/, Android/.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..', '..');
const sourceDir = path.join(root, 'Source');
const pkg = require(path.join(sourceDir, 'package.json'));
const version = pkg.version;

function run(title, command, args, opts = {}) {
  console.log(`\n=== ${title} ===`);
  const result = spawnSync(command, args, {
    cwd: opts.cwd || sourceDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      CSC_IDENTITY_AUTO_DISCOVERY: 'false',
      ...(opts.env || {}),
    },
  });
  if (result.status !== 0) {
    console.error(`${title} failed with exit code ${result.status}`);
    process.exit(result.status || 1);
  }
}

// 1. Web (static site with PWA files).
run('Web build', process.execPath, [path.join(__dirname, 'build-web.js')]);

// 2. PC (Electron: NSIS installer + portable exe). Building also refreshes Web/ first so the
//    packaged app always contains the same game payload.
run('PC build (electron-builder)', process.execPath, [
  path.join(sourceDir, 'node_modules', 'electron-builder', 'cli.js'),
  '--win', 'nsis', 'portable', '--x64',
]);

// 3. Desktop copies.
const buildDir = path.join(sourceDir, 'pc-build');
const pcDir = path.join(root, 'PC');
const artifacts = [
  [`Suzul-Setup-${version}.exe`, `Suzul-Setup-${version}.exe`],
  [`Suzul-Portable-${version}.exe`, `Suzul-Portable-${version}.exe`],
];
for (const [from, to] of artifacts) {
  const src = path.join(buildDir, from);
  if (!fs.existsSync(src)) {
    console.error(`Missing PC artifact: ${src}`);
    process.exit(1);
  }
  fs.copyFileSync(src, path.join(pcDir, to));
  console.log(`Copied ${to} (${(fs.statSync(src).size / 1024 / 1024).toFixed(1)} MB)`);
}

// 4. Android.
run('Android build', process.execPath, [path.join(__dirname, 'build-android.js')]);

console.log('\nAll builds finished: Web/, PC/, Android/.');
