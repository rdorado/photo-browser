import { getDesktopBridge } from '@renderer/services/platform/desktopBridge';
import type {
  PluginExecutionRequest,
  PluginExecutionResult,
  PluginManifest,
  WorkerProgressEvent,
} from '../types/pluginTypes';

export async function fetchInstalledPlugins(): Promise<PluginManifest[]> {
  return getDesktopBridge().plugins.list();
}

export async function togglePluginEnabled(
  pluginId: string,
  enabled: boolean
): Promise<PluginManifest[]> {
  return getDesktopBridge().plugins.toggle(pluginId, enabled);
}

export async function executePluginJob(
  request: PluginExecutionRequest
): Promise<PluginExecutionResult> {
  return getDesktopBridge().plugins.execute(request);
}

export function subscribePluginProgress(
  callback: (event: WorkerProgressEvent) => void
): () => void {
  return getDesktopBridge().plugins.onProgress(callback);
}
