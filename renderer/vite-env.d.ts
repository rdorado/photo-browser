/// <reference types="vite/client" />

import type { DesktopAPI } from '@shared/types/ipc';

declare global {
  interface Window {
    desktopAPI?: DesktopAPI;
  }
}
