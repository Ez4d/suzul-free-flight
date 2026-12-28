#!/usr/bin/env node
'use strict';

/**
 * Builds the signed Android release APK.
 *
 *  1. Copies Source/web -> Source/android/app/src/main/assets/www (the game payload)
 *  2. Runs Gradle "assembleRelease" (AGP 8.5.2 / Gradle 8.7 wrapper)
 *  3. Copies the signed APK to <Desktop>/Suzul/Android/Suzul-v1.0.0.apk
 *
 * Requirements: JDK 17+ on PATH/JAVA_HOME and the Android SDK (platform 34, build-tools 34.0.0).
 * The SDK location is taken from ANDROID_HOME / ANDROID_SDK_ROOT, or the default
 * %LOCALAPPDATA%\Android\Sdk on Windows.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..', '..');
const androidDir = path.join(root, 'Source', 'android');
const webDir = path.join(root, 'Source', 'web');
const assetsDir = path.join(androidDir, 'app', 'src', 'main', 'assets', 'www');
const outDir = path.join(root, 'Android');

function defaultSdk() {
  if (process.env.ANDROID_HOME) return process.env.ANDROID_HOME;
  if (process.env.ANDROID_SDK_ROOT) return process.env.ANDROID_SDK_ROOT;
  if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
    return path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk');
  }
  return path.join(os.homedir(), 'Android', 'Sdk');
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name);
    const b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
}

const sdk = defaultSdk();
if (!fs.existsSync(path.join(sdk, 'platforms', 'android-34', 'android.jar'))) {
  console.error(`Android SDK platform 34 not found under "${sdk}". Set ANDROID_HOME to your SDK.`);
  process.exit(1);
}
if (!fs.existsSync(path.join(androidDir, 'suzul-release.keystore'))) {
  console.error('Missing Source/android/suzul-release.keystore + keystore.properties (release signing key).');
  process.exit(1);
}

// 1. Fresh copy of the game payload.
fs.rmSync(assetsDir, { recursive: true, force: true });
copyDir(webDir, assetsDir);
console.log(`Game payload copied to ${assetsDir}`);

// 2. Gradle build.
const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
const result = spawnSync(gradlew, ['--no-daemon', 'assembleRelease'], {
  cwd: androidDir,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk },
});
if (result.status !== 0) {
  console.error('Gradle build failed.');
  process.exit(result.status || 1);
}

// 3. Publish the APK.
const apk = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
if (!fs.existsSync(apk)) {
  console.error(`APK not found at ${apk}`);
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });
const dest = path.join(outDir, 'Suzul-v1.0.0.apk');
fs.copyFileSync(apk, dest);
const size = fs.statSync(dest).size;
console.log(`Signed APK copied to ${dest} (${(size / 1024 / 1024).toFixed(2)} MB)`);
