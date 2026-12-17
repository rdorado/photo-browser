import React, { useEffect } from 'react';
import { PenTool } from 'lucide-react';
import { useVectorStore } from '../state/useVectorStore';
import styles from './VectorInspectorCard.module.css';

interface VectorInspectorCardProps {
  assetId: string;
  url: string;
}

export const VectorInspectorCard: React.FC<VectorInspectorCardProps> = ({ assetId, url }) => {
  const summary = useVectorStore((s) => s.summaries[assetId]);
  const inspectVectorAsset = useVectorStore((s) => s.inspectVectorAsset);

  useEffect(() => {
    inspectVectorAsset(assetId, url);
  }, [assetId, url, inspectVectorAsset]);

  if (!summary) return null;

  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <PenTool size={13} />
        <span>Vector Geometry</span>
      </div>
      <div className={styles.grid}>
        <div>
          <span className={styles.label}>ViewBox</span>
          <span className={styles.value}>{summary.viewBox || 'Auto'}</span>
        </div>
        <div>
          <span className={styles.label}>Path Nodes</span>
          <span className={styles.value}>{summary.pathCount}</span>
        </div>
        <div>
          <span className={styles.label}>Primitives</span>
          <span className={styles.value}>{summary.shapeCount}</span>
        </div>
        <div>
          <span className={styles.label}>Gradients</span>
          <span className={styles.value}>{summary.hasGradients ? 'Yes' : 'No'}</span>
        </div>
      </div>
    </section>
  );
};
