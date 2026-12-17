export type PluginCapability = 'raster' | 'vector' | 'python' | 'ai' | 'export';

export type PluginRuntime = 'electron-worker' | 'python-cli' | 'renderer-wasm';

export interface PluginParameterSpec {
  key: string;
  label: string;
  type: 'number' | 'string' | 'boolean' | 'select';
  defaultValue: string | number | boolean;
  options?: string[];
}

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  capability: PluginCapability;
  runtime: PluginRuntime;
  enabled: boolean;
  entryPoint?: string;
  parameters?: PluginParameterSpec[];
}

export interface PluginExecutionRequest {
  pluginId: string;
  assetIds: string[];
  assetPaths: string[];
  params: Record<string, string | number | boolean>;
}

export interface PluginExecutionResult {
  jobId: string;
  pluginId: string;
  status: 'completed' | 'failed';
  processedCount: number;
  durationMs: number;
  summary: string;
  outputs?: Record<string, unknown>;
}

export interface WorkerProgressEvent {
  jobId: string;
  pluginId: string;
  progress: number;
  stage: string;
  completed?: boolean;
}
