import { create } from 'zustand';
import { getDesktopBridge, isElectronRuntime } from '@renderer/services/platform/desktopBridge';
import { useRasterStore } from '@renderer/features/raster/state/useRasterStore';
import {
  parseBrowserFileList,
  pickNativeDirectory,
  scanWorkspaceDirectory,
} from '../services/projectService';
import type { ActiveWorkbenchModal, WorkspaceBackendStatus } from '../types/projectTypes';

interface ProjectState {
  workspacePath: string;
  pythonStatus: WorkspaceBackendStatus;
  runtimePlatform: 'electron' | 'web';
  isSidebarCollapsed: boolean;
  isWindowMaximized: boolean;
  activeModal: ActiveWorkbenchModal;
  errorMessage: string | null;

  initializeWorkspace: () => Promise<void>;
  loadServerFolder: (folderPath: string) => Promise<void>;
  openNativeOrBrowserFolder: (fallbackClick: () => void) => Promise<void>;
  importBrowserFiles: (files: FileList) => void;
  toggleSidebar: () => void;
  setActiveModal: (modal: ActiveWorkbenchModal) => void;
  setWindowMaximized: (maximized: boolean) => void;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  workspacePath: './public/sample_images',
  pythonStatus: 'loading',
  runtimePlatform: isElectronRuntime() ? 'electron' : 'web',
  isSidebarCollapsed: false,
  isWindowMaximized: false,
  activeModal: null,
  errorMessage: null,

  initializeWorkspace: async () => {
    const bridge = getDesktopBridge();
    try {
      const info = await bridge.getAppInfo();
      const maximized = await bridge.windowControls.isMaximized();
      set({ runtimePlatform: info.platform, isWindowMaximized: maximized });
    } catch {
      // Keep default runtime metadata
    }

    await get().loadServerFolder('./public/sample_images');
  },

  loadServerFolder: async (folderPath) => {
    set({ pythonStatus: 'loading', errorMessage: null, workspacePath: folderPath });
    try {
      const result = await scanWorkspaceDirectory(folderPath);
      if (result.status === 'success' && result.images) {
        useRasterStore.getState().setImages(result.images);
        set({
          pythonStatus: 'connected',
          workspacePath: result.targetDirectory || folderPath,
        });
      } else {
        set({
          pythonStatus: 'error',
          errorMessage: result.error || 'Failed to scan directory',
        });
      }
    } catch (err) {
      set({
        pythonStatus: 'error',
        errorMessage: err instanceof Error ? err.message : 'Python backend unavailable',
      });
    }
  },

  openNativeOrBrowserFolder: async (fallbackClick) => {
    if (isElectronRuntime()) {
      const chosen = await pickNativeDirectory();
      if (chosen) {
        await get().loadServerFolder(chosen);
      }
      return;
    }
    fallbackClick();
  },

  importBrowserFiles: (files) => {
    const parsed = parseBrowserFileList(files);
    if (parsed.length === 0) return;
    useRasterStore.getState().setImages(parsed);
    set({ workspacePath: parsed[0]?.folder || 'Local Folder' });
  },

  toggleSidebar: () => set((s) => ({ isSidebarCollapsed: !s.isSidebarCollapsed })),
  setActiveModal: (modal) => set({ activeModal: modal }),
  setWindowMaximized: (maximized) => set({ isWindowMaximized: maximized }),
}));
