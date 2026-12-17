import type { DesktopAPI } from '@shared/types/ipc';
import { createWebDesktopAdapter } from './webBridge';

let cachedBridge: DesktopAPI | null = null;

export function getDesktopBridge(): DesktopAPI {
  if (cachedBridge) {
    return cachedBridge;
  }

  if (typeof window !== 'undefined' && window.desktopAPI) {
    cachedBridge = window.desktopAPI;
    return cachedBridge;
  }

  cachedBridge = createWebDesktopAdapter();
  return cachedBridge;
}

export function isElectronRuntime(): boolean {
  return typeof window !== 'undefined' && Boolean(window.desktopAPI);
}
