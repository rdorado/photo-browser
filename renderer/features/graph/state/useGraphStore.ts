import { create } from 'zustand';
import type { ImageItem } from '@shared/types/media';
import { runProcessingGraph } from '../services/graphEngine';
import type { GraphEdge, PipelineRunLog, ProcessingNode } from '../types/graphTypes';

const DEFAULT_NODES: ProcessingNode[] = [
  { id: 'node-source', label: 'Selected Folder Assets', kind: 'source', enabled: true },
  {
    id: 'node-raster',
    label: 'Raster EXIF & Palette',
    kind: 'raster-op',
    pluginId: 'raster-exif-enricher',
    enabled: true,
  },
  {
    id: 'node-vector',
    label: 'Vector SVG Inspector',
    kind: 'vector-op',
    pluginId: 'vector-svg-optimizer',
    enabled: true,
  },
  { id: 'node-export', label: 'JSON Manifest Sink', kind: 'export', enabled: true },
];

const DEFAULT_EDGES: GraphEdge[] = [
  { id: 'e1', from: 'node-source', to: 'node-raster' },
  { id: 'e2', from: 'node-raster', to: 'node-vector' },
  { id: 'e3', from: 'node-vector', to: 'node-export' },
];

interface GraphState {
  nodes: ProcessingNode[];
  edges: GraphEdge[];
  isRunning: boolean;
  lastLogs: PipelineRunLog[];

  toggleNode: (nodeId: string) => void;
  executePipeline: (assets: ImageItem[]) => Promise<void>;
}

export const useGraphStore = create<GraphState>((set, get) => ({
  nodes: DEFAULT_NODES,
  edges: DEFAULT_EDGES,
  isRunning: false,
  lastLogs: [],

  toggleNode: (nodeId) =>
    set((s) => ({
      nodes: s.nodes.map((n) => (n.id === nodeId ? { ...n, enabled: !n.enabled } : n)),
    })),

  executePipeline: async (assets) => {
    set({ isRunning: true });
    try {
      const logs = await runProcessingGraph(get().nodes, get().edges, assets);
      set({ lastLogs: logs, isRunning: false });
    } catch {
      set({ isRunning: false });
    }
  },
}));
