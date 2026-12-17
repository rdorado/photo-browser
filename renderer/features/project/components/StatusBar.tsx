import React from 'react';
import { ArrowUpDown, Grid, HardDrive, Image as ImageIcon } from 'lucide-react';
import type { SortField } from '@shared/types/media';
import { useRasterStore } from '@renderer/features/raster/state/useRasterStore';
import styles from './StatusBar.module.css';

interface StatusBarProps {
  totalCount: number;
  filteredCount: number;
  totalSizeFormatted: string;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  totalCount,
  filteredCount,
  totalSizeFormatted,
}) => {
  const gridSize = useRasterStore((s) => s.gridSize);
  const setGridSize = useRasterStore((s) => s.setGridSize);
  const sortField = useRasterStore((s) => s.sortField);
  const setSortField = useRasterStore((s) => s.setSortField);
  const sortOrder = useRasterStore((s) => s.sortOrder);
  const toggleSortOrder = useRasterStore((s) => s.toggleSortOrder);

  return (
    <footer className={styles.statusBar}>
      <div className={styles.leftStats}>
        <div className={styles.statItem}>
          <ImageIcon size={12} className={styles.accentIcon} />
          <span>
            {filteredCount === totalCount
              ? `${totalCount} items`
              : `${filteredCount} of ${totalCount} items`}
          </span>
        </div>

        <div className={styles.statItem}>
          <HardDrive size={12} className={styles.amberIcon} />
          <span>{totalSizeFormatted}</span>
        </div>
      </div>

      <div className={styles.rightControls}>
        <div className={styles.controlGroup}>
          <ArrowUpDown size={12} />
          <span>Sort:</span>
          <select
            value={sortField}
            onChange={(e) => setSortField(e.target.value as SortField)}
            className={styles.select}
          >
            <option value="name">Filename</option>
            <option value="size">File Size</option>
            <option value="date">Date Modified</option>
            <option value="dimensions">Dimensions</option>
            <option value="extension">Format</option>
          </select>

          <button
            type="button"
            onClick={toggleSortOrder}
            className={styles.orderBtn}
            title="Toggle Ascending / Descending"
          >
            {sortOrder.toUpperCase()}
          </button>
        </div>

        <div className={styles.controlGroup}>
          <Grid size={12} />
          <span>Size:</span>
          <input
            type="range"
            min={1}
            max={4}
            step={1}
            value={gridSize}
            onChange={(e) => setGridSize(Number(e.target.value))}
            className={styles.slider}
            title="Adjust Thumbnail Size"
          />
        </div>
      </div>
    </footer>
  );
};
