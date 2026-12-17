import { BrowserWindow, app } from 'electron';
import { registerAllIpcHandlers } from './ipc/registerHandlers';
import { registerMediaProtocolHandler, registerMediaProtocolPrivileges } from './protocol';
import { createMainWindow } from './windowManager';

registerMediaProtocolPrivileges();

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const existing = BrowserWindow.getAllWindows()[0];
    if (existing) {
      if (existing.isMinimized()) existing.restore();
      existing.focus();
    }
  });

  app.whenReady().then(() => {
    registerMediaProtocolHandler();
    registerAllIpcHandlers();
    createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
