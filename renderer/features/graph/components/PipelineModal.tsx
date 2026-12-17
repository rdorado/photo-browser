import React from 'react';
import { Play, Workflow, X } from 'lucide-react';
import type { ImageItem } from '@shared/types/media';
import { Badge } from '@renderer/components/Badge/Badge';
import { Button } from '@renderer/components/Button/Button';
import { useProjectStore } from '@renderer/features/project/state/useProjectStore';
import { useGraphStore } from '../state/useGraphStore';
import styles from './PipelineModal.module.css';

interface PipelineModalProps {
  targetImages: ImageItem[];
}

export const PipelineModal: React.FC<PipelineModalProps> = ({ targetImages }) => {
  const activeModal = useProjectStore((s) => s.activeModal);
  const setActiveModal = useProjectStore((s) => s.setActiveModal);

  const nodes = useGraphStore((s) => s.nodes);
  const isRunning = useGraphStore((s) => s.isRunning);
  const lastLogs = useGraphStore((s) => s.lastLogs);
  const toggleNode = useGraphStore((s) => s.toggleNode);
  const executePipeline = useGraphStore((s) => s.executePipeline);

  if (activeModal !== 'graph') return null;

  return (
    <div className={styles.backdrop} onClick={() => setActiveModal(null)}>
      <div className={styles.dialog} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.title}>
            <Workflow size={16} />
            <span>Processing Graph Pipeline</span>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setActiveModal(null)}>
            <X size={16} />
          </Button>
        </div>

        <div className={styles.content}>
          <div className={styles.nodeChain}>
            {nodes.map((node, index) => (
              <div key={node.id} className={styles.nodeCard}>
                <div className={styles.nodeInfo}>
                  <Badge tone="neutral">#{index + 1}</Badge>
                  <span className={styles.nodeName}>{node.label}</span>
                  <Badge tone="accent">{node.kind}</Badge>
                </div>
                <Button
                  variant={node.enabled ? 'active' : 'secondary'}
                  size="sm"
                  onClick={() => toggleNode(node.id)}
                >
                  {node.enabled ? 'Active' : 'Bypassed'}
                </Button>
              </div>
            ))}
          </div>

          {lastLogs.length > 0 && (
            <div className={styles.logsBox}>
              {lastLogs.map((log) => (
                <div key={log.nodeId} className={styles.logRow}>
                  <span>
                    {log.label}: {log.detail}
                  </span>
                  <span>{log.durationMs}ms</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={styles.footer}>
          <span className={styles.assetHint}>
            Target scope: {targetImages.length} asset(s)
          </span>
          <Button
            variant="primary"
            disabled={isRunning || targetImages.length === 0}
            onClick={() => executePipeline(targetImages)}
          >
            <Play size={13} fill="currentColor" />
            <span>{isRunning ? 'Executing...' : 'Execute Graph'}</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
