import { create } from 'zustand';
import {
  executePluginJob,
  fetchInstalledPlugins,
  subscribePluginProgress,
  togglePluginEnabled,
} from '../services/pluginService';
import type {
  PluginExecutionRequest,
  PluginExecutionResult,
  PluginManifest,
  WorkerProgressEvent,
} from '../types/pluginTypes';

interface PluginState {
  plugins: PluginManifest[];
  activeProgress: WorkerProgressEvent | null;
  lastResult: PluginExecutionResult | null;
  isLoaded: boolean;

  loadPlugins: () => Promise<void>;
  togglePlugin: (pluginId: string, enabled: boolean) => Promise<void>;
  runPlugin: (request: PluginExecutionRequest) => Promise<PluginExecutionResult>;
}

let progressUnsubscribe: (() => void) | null = null;

export const usePluginStore = create<PluginState>((set) => ({
  plugins: [],
  activeProgress: null,
  lastResult: null,
  isLoaded: false,

  loadPlugins: async () => {
    if (!progressUnsubscribe) {
      progressUnsubscribe = subscribePluginProgress((event) => {
        set({ activeProgress: event.completed ? null : event });
      });
    }
    const list = await fetchInstalledPlugins();
    set({ plugins: list, isLoaded: true });
  },

  togglePlugin: async (pluginId, enabled) => {
    const updated = await togglePluginEnabled(pluginId, enabled);
    set({ plugins: updated });
  },

  runPlugin: async (request) => {
    const result = await executePluginJob(request);
    set({ lastResult: result, activeProgress: null });
    return result;
  },
}));
