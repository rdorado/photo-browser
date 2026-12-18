import { create } from 'zustand';
import type { FilterState, ImageItem, SortField, SortOrder, ViewMode } from '@shared/types/media';

const DEFAULT_FILTERS: FilterState = {
  selectedExtension: 'ALL',
  minWidth: 0,
  aspectRatioFilter: 'ALL',
  favoritesOnly: false,
};

interface RasterState {
  images: ImageItem[];
  selectedFolder: string;
  selectedIds: string[];
  inspectedImageId: string | null;
  lightboxImageId: string | null;

  viewMode: ViewMode;
  gridSize: number;
  searchQuery: string;
  activeTag: string;
  showFilterBar: boolean;
  filterState: FilterState;
  sortField: SortField;
  sortOrder: SortOrder;

  isSlideshowPlaying: boolean;
  slideshowIntervalSec: number;

  setImages: (images: ImageItem[]) => void;
  setSelectedFolder: (folder: string) => void;
  toggleSelectImage: (id: string, multi: boolean) => void;
  selectAll: (ids: string[]) => void;
  clearSelection: () => void;
  setInspectedImageId: (id: string | null) => void;
  setLightboxImageId: (id: string | null) => void;

  toggleFavorite: (id: string) => void;
  batchFavorite: () => void;
  updateImage: (updated: ImageItem) => void;

  setViewMode: (mode: ViewMode) => void;
  setGridSize: (size: number) => void;
  setSearchQuery: (q: string) => void;
  setActiveTag: (tag: string) => void;
  toggleFilterBar: () => void;
  closeFilterBar: () => void;
  setFilterState: (updater: Partial<FilterState> | ((prev: FilterState) => FilterState)) => void;
  resetFilters: () => void;
  setSortField: (field: SortField) => void;
  toggleSortOrder: () => void;

  startSlideshow: (firstId: string) => void;
  setSlideshowPlaying: (playing: boolean) => void;
  setSlideshowIntervalSec: (sec: number) => void;
}

function revokeBlobUrls(images: ImageItem[]): void {
  for (const img of images) {
    if (img.url.startsWith('blob:')) {
      URL.revokeObjectURL(img.url);
    }
  }
}

export const useRasterStore = create<RasterState>((set, get) => ({
  images: [],
  selectedFolder: 'ALL',
  selectedIds: [],
  inspectedImageId: null,
  lightboxImageId: null,

  viewMode: 'grid',
  gridSize: 2,
  searchQuery: '',
  activeTag: '',
  showFilterBar: false,
  filterState: DEFAULT_FILTERS,
  sortField: 'name',
  sortOrder: 'asc',

  isSlideshowPlaying: false,
  slideshowIntervalSec: 3,

  setImages: (nextImages) => {
    const prev = get().images;
    revokeBlobUrls(prev);
    set({
      images: nextImages,
      selectedFolder: 'ALL',
      selectedIds: [],
      inspectedImageId: null,
      lightboxImageId: null,
      activeTag: '',
      searchQuery: '',
      filterState: DEFAULT_FILTERS,
    });
  },

  setSelectedFolder: (folder) => set({ selectedFolder: folder }),

  toggleSelectImage: (id, multi) => {
    const current = get().selectedIds;
    if (multi) {
      const exists = current.includes(id);
      set({
        selectedIds: exists ? current.filter((item) => item !== id) : [...current, id],
      });
    } else {
      set({
        selectedIds: [id],
        inspectedImageId: id,
      });
    }
  },

  selectAll: (ids) => set({ selectedIds: ids }),
  clearSelection: () => set({ selectedIds: [] }),
  setInspectedImageId: (id) => set({ inspectedImageId: id }),
  setLightboxImageId: (id) =>
    set({
      lightboxImageId: id,
      isSlideshowPlaying: id === null ? false : get().isSlideshowPlaying,
    }),

  toggleFavorite: (id) =>
    set((s) => ({
      images: s.images.map((img) =>
        img.id === id ? { ...img, favorite: !img.favorite } : img
      ),
    })),

  batchFavorite: () => {
    const selectedSet = new Set(get().selectedIds);
    set((s) => ({
      images: s.images.map((img) =>
        selectedSet.has(img.id) ? { ...img, favorite: true } : img
      ),
    }));
  },

  updateImage: (updated) =>
    set((s) => ({
      images: s.images.map((img) => (img.id === updated.id ? updated : img)),
    })),

  setViewMode: (viewMode) => set({ viewMode }),
  setGridSize: (gridSize) => set({ gridSize }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setActiveTag: (activeTag) => set({ activeTag }),
  toggleFilterBar: () => set((s) => ({ showFilterBar: !s.showFilterBar })),
  closeFilterBar: () => set({ showFilterBar: false }),

  setFilterState: (updater) =>
    set((s) => ({
      filterState:
        typeof updater === 'function'
          ? updater(s.filterState)
          : { ...s.filterState, ...updater },
    })),

  resetFilters: () =>
    set({
      filterState: DEFAULT_FILTERS,
      activeTag: '',
      searchQuery: '',
    }),

  setSortField: (sortField) => set({ sortField }),
  toggleSortOrder: () =>
    set((s) => ({ sortOrder: s.sortOrder === 'asc' ? 'desc' : 'asc' })),

  startSlideshow: (firstId) =>
    set({
      lightboxImageId: firstId,
      isSlideshowPlaying: true,
    }),

  setSlideshowPlaying: (isSlideshowPlaying) => set({ isSlideshowPlaying }),
  setSlideshowIntervalSec: (slideshowIntervalSec) => set({ slideshowIntervalSec }),
}));
