import { create } from 'zustand';
import { getDesktopBridge, isElectronRuntime } from '@renderer/services/platform/desktopBridge';
import { useRasterStore } from '@renderer/features/raster/state/useRasterStore';
import {
  parseBrowserFileList,
  pickNativeDirectory,
  scanWorkspaceDirectory,
} from '../services/projectService';
import type { ActiveWorkbenchModal, WorkspaceBackendStatus } from '../types/projectTypes';

const DEFAULT_SAMPLE_FOLDER = './public/sample_images';
const SAVED_WORKSPACE_KEY = 'last-electron-workspace-path';

let latestScanSeq = 0;

function readSavedElectronWorkspace(): string | null {
  if (!isElectronRuntime()) return null;
  try {
    return localStorage.getItem(SAVED_WORKSPACE_KEY);
  } catch {
    return null;
  }
}

function saveElectronWorkspace(folderPath: string): void {
  if (!isElectronRuntime()) return;
  try {
    localStorage.setItem(SAVED_WORKSPACE_KEY, folderPath);
  } catch {
    // Ignore storage access errors
  }
}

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
  workspacePath: DEFAULT_SAMPLE_FOLDER,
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

    const savedFolder = readSavedElectronWorkspace();
    if (savedFolder && savedFolder !== DEFAULT_SAMPLE_FOLDER) {
      const loaded = await scanWorkspaceDirectory(savedFolder).catch(() => null);
      if (loaded && loaded.status === 'success' && loaded.images.length > 0) {
        useRasterStore.getState().setImages(loaded.images);
        set({
          pythonStatus: 'connected',
          workspacePath: loaded.targetDirectory || savedFolder,
          errorMessage: null,
        });
        return;
      }
    }

    await get().loadServerFolder(DEFAULT_SAMPLE_FOLDER);
  },

  loadServerFolder: async (folderPath) => {
    const scanSeq = ++latestScanSeq;
    set({ pythonStatus: 'loading', errorMessage: null, workspacePath: folderPath });
    try {
      const result = await scanWorkspaceDirectory(folderPath);
      if (scanSeq !== latestScanSeq) return;

      if (result.status === 'success' && result.images) {
        useRasterStore.getState().setImages(result.images);
        const resolvedDir = result.targetDirectory || folderPath;
        saveElectronWorkspace(resolvedDir);
        set({
          pythonStatus: 'connected',
          workspacePath: resolvedDir,
        });
      } else {
        set({
          pythonStatus: 'error',
          errorMessage: result.error || 'Failed to scan directory',
        });
      }
    } catch (err) {
      if (scanSeq !== latestScanSeq) return;
      set({
        pythonStatus: 'error',
        errorMessage: err instanceof Error ? err.message : 'Backend directory scan failed',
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
    latestScanSeq += 1;
    useRasterStore.getState().setImages(parsed);
    set({ workspacePath: parsed[0]?.folder || 'Local Folder' });
  },

  toggleSidebar: () => set((s) => ({ isSidebarCollapsed: !s.isSidebarCollapsed })),
  setActiveModal: (modal) => set({ activeModal: modal }),
  setWindowMaximized: (maximized) => set({ isWindowMaximized: maximized }),
}));
