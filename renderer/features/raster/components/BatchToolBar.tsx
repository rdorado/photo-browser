import React from 'react';
import { CheckSquare, Download, Layers, Play, Square, Star, X } from 'lucide-react';
import type { ImageItem } from '@shared/types/media';
import { exportSelectedManifest } from '@renderer/features/export/services/exportService';
import { useRasterStore } from '../state/useRasterStore';
import styles from './BatchToolBar.module.css';

interface BatchToolBarProps {
  filteredImages: ImageItem[];
}

export const BatchToolBar: React.FC<BatchToolBarProps> = ({ filteredImages }) => {
  const selectedIds = useRasterStore((s) => s.selectedIds);
  const selectAll = useRasterStore((s) => s.selectAll);
  const clearSelection = useRasterStore((s) => s.clearSelection);
  const batchFavorite = useRasterStore((s) => s.batchFavorite);
  const startSlideshow = useRasterStore((s) => s.startSlideshow);

  if (selectedIds.length === 0) return null;

  const handleExport = async () => {
    const selectedSet = new Set(selectedIds);
    const selectedItems = filteredImages.filter((img) => selectedSet.has(img.id));
    await exportSelectedManifest(selectedItems);
  };

  return (
    <div className={styles.bar}>
      <div className={styles.counter}>
        <Layers size={15} className={styles.counterIcon} />
        <span>{selectedIds.length} selected</span>
      </div>

      <div className={styles.actions}>
        {selectedIds.length < filteredImages.length ? (
          <button
            type="button"
            onClick={() => selectAll(filteredImages.map((img) => img.id))}
            className={styles.barBtn}
          >
            <CheckSquare size={13} />
            <span>Select All</span>
          </button>
        ) : (
          <button type="button" onClick={clearSelection} className={styles.barBtn}>
            <Square size={13} />
            <span>Deselect</span>
          </button>
        )}

        <button
          type="button"
          onClick={batchFavorite}
          className={`${styles.barBtn} ${styles.barBtnWarn}`}
        >
          <Star size={13} fill="currentColor" />
          <span>Mark Fav</span>
        </button>

        <button
          type="button"
          onClick={() => startSlideshow(selectedIds[0])}
          className={`${styles.barBtn} ${styles.barBtnSuccess}`}
        >
          <Play size={13} fill="currentColor" />
          <span>Play Selected</span>
        </button>

        <button
          type="button"
          onClick={handleExport}
          className={styles.barBtn}
          title="Export JSON manifest of selected assets"
        >
          <Download size={13} />
          <span>Export Manifest</span>
        </button>
      </div>

      <button
        type="button"
        onClick={clearSelection}
        className={styles.closeBtn}
        title="Clear Selection"
      >
        <X size={15} />
      </button>
    </div>
  );
};
