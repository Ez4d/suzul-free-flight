'use strict';

const { contextBridge } = require('electron');

// Minimal, read-only bridge. The game itself stays a self-contained web app.
contextBridge.exposeInMainWorld('suzulDesktop', Object.freeze({
  platform: process.platform,
  version: '1.0.0',
}));
