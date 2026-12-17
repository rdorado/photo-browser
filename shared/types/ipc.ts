import type { DirectoryListing, ScanResult } from './media';
import type {
  PluginExecutionRequest,
  PluginExecutionResult,
  PluginManifest,
  WorkerProgressEvent,
} from './plugin';

export interface AppRuntimeInfo {
  platform: 'electron' | 'web';
  osPlatform: string;
  appVersion: string;
  electronVersion?: string;
  nodeVersion?: string;
}

export interface PythonStatusInfo {
  status: 'connected' | 'loading' | 'error';
  executable: string;
  scriptAvailable: boolean;
  message?: string;
}

export interface ExportManifestResult {
  saved: boolean;
  filePath?: string;
  bytesWritten?: number;
}

export interface DesktopAPI {
  getAppInfo: () => Promise<AppRuntimeInfo>;

  windowControls: {
    minimize: () => Promise<void>;
    toggleMaximize: () => Promise<boolean>;
    close: () => Promise<void>;
    isMaximized: () => Promise<boolean>;
    onStateChange: (callback: (isMaximized: boolean) => void) => () => void;
  };

  fileSystem: {
    pickDirectory: () => Promise<string | null>;
    scanDirectory: (folderPath: string) => Promise<ScanResult>;
    listDirectories: (rootDir?: string) => Promise<DirectoryListing>;
    exportManifest: (suggestedName: string, content: string) => Promise<ExportManifestResult>;
  };

  python: {
    getStatus: () => Promise<PythonStatusInfo>;
    runJob: (action: string, targetPath: string) => Promise<unknown>;
  };

  plugins: {
    list: () => Promise<PluginManifest[]>;
    toggle: (pluginId: string, enabled: boolean) => Promise<PluginManifest[]>;
    execute: (request: PluginExecutionRequest) => Promise<PluginExecutionResult>;
    onProgress: (callback: (event: WorkerProgressEvent) => void) => () => void;
  };
}
