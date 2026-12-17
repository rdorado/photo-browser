import { useMemo } from 'react';
import { useDebouncedValue } from '@renderer/hooks/useDebouncedValue';
import { formatBytes } from '@renderer/features/project/services/projectService';
import { useRasterStore } from '../state/useRasterStore';

export function useFilteredImages() {
  const images = useRasterStore((s) => s.images);
  const selectedFolder = useRasterStore((s) => s.selectedFolder);
  const searchQuery = useRasterStore((s) => s.searchQuery);
  const activeTag = useRasterStore((s) => s.activeTag);
  const filterState = useRasterStore((s) => s.filterState);
  const sortField = useRasterStore((s) => s.sortField);
  const sortOrder = useRasterStore((s) => s.sortOrder);

  const debouncedQuery = useDebouncedValue(searchQuery, 140);

  const folders = useMemo(() => {
    const map = new Map<string, number>();
    for (const img of images) {
      map.set(img.folder, (map.get(img.folder) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, count]) => ({ name, count }));
  }, [images]);

  const availableExtensions = useMemo(
    () => Array.from(new Set(images.map((img) => img.extension))).sort(),
    [images]
  );

  const availableAspectRatios = useMemo(
    () => Array.from(new Set(images.map((img) => img.aspectRatio))).sort(),
    [images]
  );

  const allTags = useMemo(
    () => Array.from(new Set(images.flatMap((img) => img.tags || []))).sort(),
    [images]
  );

  const favoriteCount = useMemo(
    () => images.reduce((acc, img) => acc + (img.favorite ? 1 : 0), 0),
    [images]
  );

  const filteredImages = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();

    return images
      .filter((img) => {
        if (selectedFolder !== 'ALL' && img.folder !== selectedFolder) {
          return false;
        }
        if (filterState.favoritesOnly && !img.favorite) {
          return false;
        }
        if (activeTag && !(img.tags || []).includes(activeTag)) {
          return false;
        }
        if (
          filterState.selectedExtension !== 'ALL' &&
          img.extension !== filterState.selectedExtension
        ) {
          return false;
        }
        if (
          filterState.aspectRatioFilter !== 'ALL' &&
          img.aspectRatio !== filterState.aspectRatioFilter
        ) {
          return false;
        }
        if (filterState.minWidth > 0 && img.width < filterState.minWidth) {
          return false;
        }
        if (q) {
          const matchName = img.name.toLowerCase().includes(q);
          const matchFolder = img.folder.toLowerCase().includes(q);
          const matchTag = (img.tags || []).some((t) => t.toLowerCase().includes(q));
          const matchCamera = img.exif?.camera?.toLowerCase().includes(q);
          if (!matchName && !matchFolder && !matchTag && !matchCamera) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        let comparison = 0;
        if (sortField === 'dimensions') {
          comparison = a.width * a.height - b.width * b.height;
        } else if (sortField === 'size') {
          comparison = a.size - b.size;
        } else if (sortField === 'date') {
          comparison = a.modifiedAt.localeCompare(b.modifiedAt);
        } else if (sortField === 'extension') {
          comparison = a.extension.localeCompare(b.extension);
        } else {
          comparison = a.name.localeCompare(b.name);
        }
        return sortOrder === 'asc' ? comparison : -comparison;
      });
  }, [
    images,
    selectedFolder,
    debouncedQuery,
    activeTag,
    filterState,
    sortField,
    sortOrder,
  ]);

  const totalSizeFormatted = useMemo(() => {
    const totalBytes = filteredImages.reduce((sum, img) => sum + img.size, 0);
    return formatBytes(totalBytes);
  }, [filteredImages]);

  return {
    filteredImages,
    folders,
    availableExtensions,
    availableAspectRatios,
    allTags,
    favoriteCount,
    totalSizeFormatted,
  };
}
