import fs from 'fs';
import path from 'path';
import { BrowserWindow, app } from 'electron';
import { IPC_CHANNELS } from '../../shared/ipc/channels';
import { getAppPaths } from './paths';

let mainWindow: BrowserWindow | null = null;

export function getMainWindow(): BrowserWindow | null {
  return mainWindow;
}

export function createMainWindow(): BrowserWindow {
  const { distDir, preloadPath } = getAppPaths();

  const win = new BrowserWindow({
    width: 1360,
    height: 840,
    minWidth: 960,
    minHeight: 620,
    frame: false,
    title: 'Local Image Browser',
    backgroundColor: '#0d1117',
    show: false,
    webPreferences: {
      preload: preloadPath,
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  win.on('maximize', () => {
    win.webContents.send(IPC_CHANNELS.WINDOW_STATE_CHANGED, true);
  });

  win.on('unmaximize', () => {
    win.webContents.send(IPC_CHANNELS.WINDOW_STATE_CHANGED, false);
  });

  win.on('closed', () => {
    if (mainWindow === win) {
      mainWindow = null;
    }
  });

  // Strict navigation & popup guard
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, targetUrl) => {
    const devServerUrl = process.env.ELECTRON_RENDERER_URL;
    if (devServerUrl && targetUrl.startsWith(devServerUrl)) {
      return;
    }
    if (!app.isPackaged && (targetUrl.startsWith('http://localhost:') || targetUrl.startsWith('http://127.0.0.1:'))) {
      return;
    }
    if (targetUrl.startsWith('file://')) {
      return;
    }
    event.preventDefault();
  });

  const devUrl = process.env.ELECTRON_RENDERER_URL;
  if (!app.isPackaged && devUrl) {
    win.loadURL(devUrl);
  } else {
    const indexHtml = path.join(distDir, 'index.html');
    if (fs.existsSync(indexHtml)) {
      win.loadFile(indexHtml);
    } else {
      win.loadURL('http://localhost:3000');
    }
  }

  mainWindow = win;
  return win;
}
