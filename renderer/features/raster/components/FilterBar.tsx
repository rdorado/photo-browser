import React from 'react';
import { Filter, X } from 'lucide-react';
import { Button } from '@renderer/components/Button/Button';
import { useRasterStore } from '../state/useRasterStore';
import styles from './FilterBar.module.css';

interface FilterBarProps {
  availableExtensions: string[];
  availableAspectRatios: string[];
}

export const FilterBar: React.FC<FilterBarProps> = ({
  availableExtensions,
  availableAspectRatios,
}) => {
  const filterState = useRasterStore((s) => s.filterState);
  const setFilterState = useRasterStore((s) => s.setFilterState);
  const resetFilters = useRasterStore((s) => s.resetFilters);
  const closeFilterBar = useRasterStore((s) => s.closeFilterBar);

  return (
    <div className={styles.filterBar}>
      <div className={styles.controls}>
        <div className={styles.title}>
          <Filter size={13} />
          <span>Refine Gallery</span>
        </div>

        <label className={styles.field}>
          <span>Format:</span>
          <select
            value={filterState.selectedExtension}
            onChange={(e) => setFilterState({ selectedExtension: e.target.value })}
            className={styles.select}
          >
            <option value="ALL">All Formats</option>
            {availableExtensions.map((ext) => (
              <option key={ext} value={ext}>
                .{ext.toUpperCase()}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span>Aspect Ratio:</span>
          <select
            value={filterState.aspectRatioFilter}
            onChange={(e) => setFilterState({ aspectRatioFilter: e.target.value })}
            className={styles.select}
          >
            <option value="ALL">All Ratios</option>
            {availableAspectRatios.map((ar) => (
              <option key={ar} value={ar}>
                {ar}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={filterState.favoritesOnly}
            onChange={(e) => setFilterState({ favoritesOnly: e.target.checked })}
          />
          <span>★ Favorites Only</span>
        </label>
      </div>

      <div className={styles.actions}>
        <button type="button" onClick={resetFilters} className={styles.resetLink}>
          Reset All Filters
        </button>
        <Button variant="ghost" size="icon" onClick={closeFilterBar} title="Close Filter Bar">
          <X size={14} />
        </Button>
      </div>
    </div>
  );
};
