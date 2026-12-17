import type { FilterState, ImageItem, SortField, SortOrder, ViewMode } from '@shared/types/media';

export interface RasterSelectionSummary {
  selectedCount: number;
  selectedImages: ImageItem[];
}

export interface RasterViewSettings {
  viewMode: ViewMode;
  gridSize: number;
  sortField: SortField;
  sortOrder: SortOrder;
  filterState: FilterState;
}
