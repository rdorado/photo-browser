export type GraphNodeKind = 'source' | 'raster-op' | 'vector-op' | 'ai-op' | 'export';

export interface ProcessingNode {
  id: string;
  label: string;
  kind: GraphNodeKind;
  pluginId?: string;
  enabled: boolean;
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
}

export interface PipelineRunLog {
  nodeId: string;
  label: string;
  status: 'completed' | 'skipped' | 'failed';
  durationMs: number;
  detail: string;
}
