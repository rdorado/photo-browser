import type {
  PluginExecutionRequest,
  PluginExecutionResult,
  PluginManifest,
  WorkerProgressEvent,
} from '../../../shared/types/plugin';
import { pythonBridge } from './pythonBridge';
import { workerPool } from './workerPool';

const DEFAULT_PLUGINS: PluginManifest[] = [
  {
    id: 'raster-exif-enricher',
    name: 'Raster EXIF & Palette Analyzer',
    version: '1.0.0',
    description: 'Extracts color histograms, aspect metadata, and dimensions in a background worker thread.',
    author: 'Core Architecture',
    capability: 'raster',
    runtime: 'electron-worker',
    enabled: true,
    parameters: [
      { key: 'sampleColors', label: 'Palette Swatches', type: 'number', defaultValue: 5 },
    ],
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
    parameters: [
      { key: 'stripComments', label: 'Validate Clean SVG', type: 'boolean', defaultValue: true },
    ],
  },
  {
    id: 'python-deep-scanner',
    name: 'Python Media Scanner Node',
    version: '1.2.0',
    description: 'Executes python_backend.py recursively over local directories for fast header parsing.',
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

class PluginHostService {
  private plugins: PluginManifest[] = [...DEFAULT_PLUGINS];

  listPlugins(): PluginManifest[] {
    return this.plugins.map((plugin) => ({ ...plugin }));
  }

  togglePlugin(pluginId: string, enabled: boolean): PluginManifest[] {
    this.plugins = this.plugins.map((plugin) =>
      plugin.id === pluginId ? { ...plugin, enabled } : plugin
    );
    return this.listPlugins();
  }

  async executePlugin(
    request: PluginExecutionRequest,
    emitProgress: (event: WorkerProgressEvent) => void
  ): Promise<PluginExecutionResult> {
    const plugin = this.plugins.find((p) => p.id === request.pluginId);
    const jobId = `job-${Date.now()}`;
    const start = Date.now();

    if (!plugin) {
      return {
        jobId,
        pluginId: request.pluginId,
        status: 'failed',
        processedCount: 0,
        durationMs: 0,
        summary: `Plugin "${request.pluginId}" not found.`,
      };
    }

    if (!plugin.enabled) {
      return {
        jobId,
        pluginId: request.pluginId,
        status: 'failed',
        processedCount: 0,
        durationMs: 0,
        summary: `Plugin "${plugin.name}" is disabled.`,
      };
    }

    if (plugin.runtime === 'python-cli') {
      emitProgress({ jobId, pluginId: plugin.id, progress: 25, stage: 'Starting Python backend...' });
      const target = request.assetPaths[0] || './public/sample_images';
      const scanResult = await pythonBridge.scanDirectory(target);
      emitProgress({
        jobId,
        pluginId: plugin.id,
        progress: 100,
        stage: 'Python scan completed',
        completed: true,
      });
      return {
        jobId,
        pluginId: plugin.id,
        status: scanResult.status === 'success' ? 'completed' : 'failed',
        processedCount: scanResult.totalImages,
        durationMs: Date.now() - start,
        summary: `Python backend scanned ${scanResult.totalImages} assets.`,
      };
    }

    const result = await workerPool.runJob(
      {
        jobId,
        task: plugin.capability === 'vector' ? 'vector-inspect' : 'batch-analyze',
        assetPaths: request.assetPaths,
        params: request.params,
      },
      (progress, stage) => {
        emitProgress({ jobId, pluginId: plugin.id, progress, stage });
      }
    );

    emitProgress({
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
      processedCount: result.processedCount,
      durationMs: result.durationMs,
      summary: `${plugin.name} processed ${result.processedCount} item(s) in ${result.durationMs}ms.`,
      outputs: result.outputs,
    };
  }
}

export const pluginHost = new PluginHostService();
