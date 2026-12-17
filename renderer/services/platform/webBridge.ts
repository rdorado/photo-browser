import type {
  AppRuntimeInfo,
  DesktopAPI,
  ExportManifestResult,
  PythonStatusInfo,
} from '@shared/types/ipc';
import type { DirectoryListing, ScanResult } from '@shared/types/media';
import type {
  PluginExecutionRequest,
  PluginExecutionResult,
  PluginManifest,
  WorkerProgressEvent,
} from '@shared/types/plugin';

const WEB_PLUGINS: PluginManifest[] = [
  {
    id: 'raster-exif-enricher',
    name: 'Raster EXIF & Palette Analyzer',
    version: '1.0.0',
    description: 'Extracts color histograms, aspect metadata, and dimensions in a background worker.',
    author: 'Core Architecture',
    capability: 'raster',
    runtime: 'electron-worker',
    enabled: true,
    parameters: [{ key: 'sampleColors', label: 'Palette Swatches', type: 'number', defaultValue: 5 }],
  },
  {
    id: 'vector-svg-optimizer',
    name: 'Vector SVG Path Inspector',
    version: '1.0.0',
    description: 'Parses SVG viewBox, path node counts, and structural geometry metadata.',
    author: 'Core Architecture',
    capability: 'vector',
    runtime: 'electron-worker',
    enabled: true,
    parameters: [{ key: 'stripComments', label: 'Validate Clean SVG', type: 'boolean', defaultValue: true }],
  },
  {
    id: 'python-deep-scanner',
    name: 'Python Media Scanner Node',
    version: '1.2.0',
    description: 'Executes python_backend.py recursively over directories for fast header parsing.',
    author: 'Core Architecture',
    capability: 'python',
    runtime: 'python-cli',
    enabled: true,
    entryPoint: 'python_backend.py',
  },
  {
    id: 'ai-semantic-tagger',
    name: 'AI Semantic Auto-Tagger (Ready)',
    version: '0.9.0',
    description: 'Extensible AI pipeline node interface for batch semantic tagging and captioning.',
    author: 'Plugin SDK',
    capability: 'ai',
    runtime: 'electron-worker',
    enabled: false,
  },
];

let webPluginState = [...WEB_PLUGINS];
const progressListeners = new Set<(event: WorkerProgressEvent) => void>();

function emitWebProgress(event: WorkerProgressEvent): void {
  for (const listener of progressListeners) {
    listener(event);
  }
}

export function createWebDesktopAdapter(): DesktopAPI {
  return {
    async getAppInfo(): Promise<AppRuntimeInfo> {
      return {
        platform: 'web',
        osPlatform: navigator.platform || 'browser',
        appVersion: '1.2.0',
      };
    },

    windowControls: {
      async minimize() {},
      async toggleMaximize() {
        return false;
      },
      async close() {},
      async isMaximized() {
        return false;
      },
      onStateChange() {
        return () => {};
      },
    },

    fileSystem: {
      async pickDirectory() {
        return null;
      },
      async scanDirectory(folderPath: string): Promise<ScanResult> {
        const res = await fetch(`/api/images?folder=${encodeURIComponent(folderPath)}`);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: Failed to scan folder`);
        }
        const data = (await res.json()) as ScanResult;
        return {
          ...data,
          images: (data.images || []).map((img) => ({
            ...img,
            kind: img.extension === 'svg' ? 'vector' : 'raster',
          })),
        };
      },
      async listDirectories(rootDir = './public/sample_images'): Promise<DirectoryListing> {
        const res = await fetch(`/api/directories?dir=${encodeURIComponent(rootDir)}`);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: Failed to list directories`);
        }
        return (await res.json()) as DirectoryListing;
      },
      async exportManifest(suggestedName: string, content: string): Promise<ExportManifestResult> {
        const blob = new Blob([content], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = suggestedName;
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return { saved: true, filePath: suggestedName, bytesWritten: content.length };
      },
    },

    python: {
      async getStatus(): Promise<PythonStatusInfo> {
        try {
          const res = await fetch('/api/health');
          if (!res.ok) {
            return {
              status: 'error',
              executable: 'python3',
              scriptAvailable: false,
            };
          }
          const health = (await res.json()) as { pythonAvailable: boolean };
          return {
            status: health.pythonAvailable ? 'connected' : 'error',
            executable: 'python3',
            scriptAvailable: health.pythonAvailable,
          };
        } catch {
          return {
            status: 'error',
            executable: 'python3',
            scriptAvailable: false,
          };
        }
      },
      async runJob(action: string, targetPath: string) {
        if (action === 'scan') {
          return this.getStatus();
        }
        return { action, targetPath };
      },
    },

    plugins: {
      async list(): Promise<PluginManifest[]> {
        return webPluginState.map((p) => ({ ...p }));
      },
      async toggle(pluginId: string, enabled: boolean): Promise<PluginManifest[]> {
        webPluginState = webPluginState.map((p) => (p.id === pluginId ? { ...p, enabled } : p));
        return webPluginState.map((p) => ({ ...p }));
      },
      async execute(request: PluginExecutionRequest): Promise<PluginExecutionResult> {
        const start = performance.now();
        const jobId = `web-job-${Date.now()}`;
        const plugin = webPluginState.find((p) => p.id === request.pluginId);
        if (!plugin || !plugin.enabled) {
          return {
            jobId,
            pluginId: request.pluginId,
            status: 'failed',
            processedCount: 0,
            durationMs: 0,
            summary: plugin ? `Plugin "${plugin.name}" is disabled.` : 'Plugin not found.',
          };
        }

        emitWebProgress({
          jobId,
          pluginId: plugin.id,
          progress: 50,
          stage: `Running ${plugin.name}...`,
        });

        await new Promise((resolve) => setTimeout(resolve, 180));

        emitWebProgress({
          jobId,
          pluginId: plugin.id,
          progress: 100,
          stage: 'Completed',
          completed: true,
        });

        return {
          jobId,
          pluginId: plugin.id,
          status: 'completed',
          processedCount: request.assetIds.length,
          durationMs: Math.round(performance.now() - start),
          summary: `${plugin.name} processed ${request.assetIds.length} selected asset(s).`,
        };
      },
      onProgress(callback: (event: WorkerProgressEvent) => void) {
        progressListeners.add(callback);
        return () => progressListeners.delete(callback);
      },
    },
  };
}
