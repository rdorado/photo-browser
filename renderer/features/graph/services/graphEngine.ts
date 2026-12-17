import type { ImageItem } from '@shared/types/media';
import { executePluginJob } from '@renderer/features/plugins/services/pluginService';
import type { GraphEdge, PipelineRunLog, ProcessingNode } from '../types/graphTypes';

export function topologicalOrder(nodes: ProcessingNode[], edges: GraphEdge[]): ProcessingNode[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const inDegree = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  const adj = new Map<string, string[]>();

  for (const edge of edges) {
    if (!nodeMap.has(edge.from) || !nodeMap.has(edge.to)) continue;
    adj.set(edge.from, [...(adj.get(edge.from) ?? []), edge.to]);
    inDegree.set(edge.to, (inDegree.get(edge.to) ?? 0) + 1);
  }

  const queue = nodes.filter((n) => (inDegree.get(n.id) ?? 0) === 0).map((n) => n.id);
  const ordered: ProcessingNode[] = [];

  while (queue.length > 0) {
    const id = queue.shift()!;
    const node = nodeMap.get(id);
    if (node) ordered.push(node);

    for (const next of adj.get(id) ?? []) {
      const nextDeg = (inDegree.get(next) ?? 1) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }

  return ordered.length === nodes.length ? ordered : nodes;
}

export async function runProcessingGraph(
  nodes: ProcessingNode[],
  edges: GraphEdge[],
  assets: ImageItem[]
): Promise<PipelineRunLog[]> {
  const ordered = topologicalOrder(nodes, edges);
  const logs: PipelineRunLog[] = [];

  for (const node of ordered) {
    if (!node.enabled) {
      logs.push({
        nodeId: node.id,
        label: node.label,
        status: 'skipped',
        durationMs: 0,
        detail: 'Node disabled',
      });
      continue;
    }

    if (node.pluginId) {
      const result = await executePluginJob({
        pluginId: node.pluginId,
        assetIds: assets.map((a) => a.id),
        assetPaths: assets.map((a) => a.path),
        params: {},
      });
      logs.push({
        nodeId: node.id,
        label: node.label,
        status: result.status === 'completed' ? 'completed' : 'failed',
        durationMs: result.durationMs,
        detail: result.summary,
      });
    } else {
      logs.push({
        nodeId: node.id,
        label: node.label,
        status: 'completed',
        durationMs: 2,
        detail: `Passed ${assets.length} asset(s)`,
      });
    }
  }

  return logs;
}
