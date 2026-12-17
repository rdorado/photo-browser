import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../../shared/ipc/channels';
import type { DesktopAPI } from '../../shared/types/ipc';
import type { PluginExecutionRequest, WorkerProgressEvent } from '../../shared/types/plugin';

const desktopAPI: DesktopAPI = {
  getAppInfo: () => ipcRenderer.invoke(IPC_CHANNELS.APP_GET_INFO),

  windowControls: {
    minimize: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_MINIMIZE),
    toggleMaximize: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_MAXIMIZE),
    close: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_CLOSE),
    isMaximized: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_IS_MAXIMIZED),
    onStateChange: (callback: (isMaximized: boolean) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, maximized: boolean) => {
        callback(maximized);
      };
      ipcRenderer.on(IPC_CHANNELS.WINDOW_STATE_CHANGED, listener);
      return () => ipcRenderer.removeListener(IPC_CHANNELS.WINDOW_STATE_CHANGED, listener);
    },
  },

  fileSystem: {
    pickDirectory: () => ipcRenderer.invoke(IPC_CHANNELS.FS_PICK_DIRECTORY),
    scanDirectory: (folderPath: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.FS_SCAN_DIRECTORY, folderPath),
    listDirectories: (rootDir?: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.FS_LIST_DIRECTORIES, rootDir),
    exportManifest: (suggestedName: string, content: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.FS_EXPORT_MANIFEST, suggestedName, content),
  },

  python: {
    getStatus: () => ipcRenderer.invoke(IPC_CHANNELS.PYTHON_GET_STATUS),
    runJob: (action: string, targetPath: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.PYTHON_RUN_JOB, action, targetPath),
  },

  plugins: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.PLUGIN_LIST),
    toggle: (pluginId: string, enabled: boolean) =>
      ipcRenderer.invoke(IPC_CHANNELS.PLUGIN_TOGGLE, pluginId, enabled),
    execute: (request: PluginExecutionRequest) =>
      ipcRenderer.invoke(IPC_CHANNELS.PLUGIN_EXECUTE, request),
    onProgress: (callback: (event: WorkerProgressEvent) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: WorkerProgressEvent) => {
        callback(payload);
      };
      ipcRenderer.on(IPC_CHANNELS.WORKER_PROGRESS, listener);
      return () => ipcRenderer.removeListener(IPC_CHANNELS.WORKER_PROGRESS, listener);
    },
  },
};

contextBridge.exposeInMainWorld('desktopAPI', desktopAPI);
