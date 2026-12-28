'use strict';

const { app, BrowserWindow, Menu, shell, session, nativeImage } = require('electron');
const path = require('path');

const APP_NAME = 'Suzul';
const startWindowed = process.argv.includes('--windowed') || process.env.SUZUL_WINDOWED === '1';

app.setName(APP_NAME);
if (process.platform === 'win32') app.setAppUserModelId('com.suzul.flight');

let mainWindow = null;

function createWindow() {
  const iconPath = path.join(__dirname, 'assets', 'icon.ico');
  const icon = nativeImage.createFromPath(iconPath);

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    show: false,
    backgroundColor: '#3187b3',
    title: 'Suzul · Free Flight',
    icon: icon.isEmpty() ? undefined : icon,
    autoHideMenuBar: true,
    fullscreen: !startWindowed,
    fullscreenable: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false,
      devTools: !app.isPackaged,
    },
  });

  // The game has its own menu and pause screen; removing the native menu also
  // stops Alt from stealing focus from the flight controls.
  Menu.setApplicationMenu(null);

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow) return;
    if (startWindowed) mainWindow.maximize();
    mainWindow.show();
    mainWindow.focus();
  });

  mainWindow.on('closed', () => { mainWindow = null; });

  // Everything is bundled: never open new windows or navigate away from the game.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file:')) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });

  // F11 / Alt+Enter toggle fullscreen at any time. F12 opens devtools in dev only.
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || !mainWindow) return;
    const key = String(input.key || '').toLowerCase();
    if (key === 'f11' || (input.alt && key === 'enter')) {
      event.preventDefault();
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
    } else if (!app.isPackaged && key === 'f12') {
      event.preventDefault();
      mainWindow.webContents.toggleDevTools();
    }
  });

  mainWindow.webContents.setVisualZoomLevelLimits(1, 1).catch(() => {});
  mainWindow.loadFile(path.join(__dirname, '..', 'web', 'index.html'));
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    // The game is fully offline: it needs no camera, microphone, notifications, etc.
    try {
      session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
      session.defaultSession.setPermissionCheckHandler(() => false);
    } catch (_) { /* ignore */ }

    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
