#!/usr/bin/env node
'use strict';

/**
 * Copies the finished, self-contained web build (Source/web) into <Desktop>/Suzul/Web.
 * The web build is plain static files: index.html (game + engine + textures in one file),
 * PWA manifest, service worker and icons. No server-side code, no external requests.
 */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const src = path.join(root, 'Source', 'web');
const dest = path.join(root, 'Web');

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name);
    const b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
}

function summarize(dir) {
  let files = 0;
  let bytes = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const s = summarize(p);
      files += s.files;
      bytes += s.bytes;
    } else {
      files += 1;
      bytes += fs.statSync(p).size;
    }
  }
  return { files, bytes };
}

if (!fs.existsSync(path.join(src, 'index.html'))) {
  console.error('Source/web/index.html is missing. Run "node tools/localize.js" first.');
  process.exit(1);
}

fs.rmSync(dest, { recursive: true, force: true });
copyDir(src, dest);

const total = summarize(dest);
console.log(`Web build copied to ${dest} (${total.files} files, ${(total.bytes / 1024 / 1024).toFixed(2)} MB)`);
console.log('Open Web/index.html directly, or serve the folder over HTTP(S) to enable offline install (PWA).');
