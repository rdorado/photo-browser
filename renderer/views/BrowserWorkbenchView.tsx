import React, { useEffect, useMemo } from 'react';
import { useKeyboardShortcuts } from '@renderer/hooks/useKeyboardShortcuts';
import { WorkbenchLayout } from '@renderer/layouts/WorkbenchLayout/WorkbenchLayout';
import { FolderExplorer } from '@renderer/features/project/components/FolderExplorer';
import { StatusBar } from '@renderer/features/project/components/StatusBar';
import { TitleBar } from '@renderer/features/project/components/TitleBar';
import { useProjectStore } from '@renderer/features/project/state/useProjectStore';
import { BatchToolBar } from '@renderer/features/raster/components/BatchToolBar';
import { FilterBar } from '@renderer/features/raster/components/FilterBar';
import { GalleryView } from '@renderer/features/raster/components/GalleryView';
import { InspectorPanel } from '@renderer/features/raster/components/InspectorPanel';
import { LightboxModal } from '@renderer/features/raster/components/LightboxModal';
import { useFilteredImages } from '@renderer/features/raster/services/useFilteredImages';
import { useRasterStore } from '@renderer/features/raster/state/useRasterStore';
import { PluginManagerModal } from '@renderer/features/plugins/components/PluginManagerModal';
import { PipelineModal } from '@renderer/features/graph/components/PipelineModal';
import { getDesktopBridge } from '@renderer/services/platform/desktopBridge';

export const BrowserWorkbenchView: React.FC = () => {
  const initializeWorkspace = useProjectStore((s) => s.initializeWorkspace);
  const setWindowMaximized = useProjectStore((s) => s.setWindowMaximized);

  const allImages = useRasterStore((s) => s.images);
  const selectedIds = useRasterStore((s) => s.selectedIds);
  const showFilterBar = useRasterStore((s) => s.showFilterBar);
  const lightboxImageId = useRasterStore((s) => s.lightboxImageId);
  const selectAll = useRasterStore((s) => s.selectAll);
  const clearSelection = useRasterStore((s) => s.clearSelection);

  const {
    filteredImages,
    folders,
    availableExtensions,
    availableAspectRatios,
    allTags,
    favoriteCount,
    totalSizeFormatted,
  } = useFilteredImages();

  useEffect(() => {
    initializeWorkspace();
    const unsub = getDesktopBridge().windowControls.onStateChange(setWindowMaximized);
    return () => unsub();
  }, [initializeWorkspace, setWindowMaximized]);

  useKeyboardShortcuts({
    isLightboxOpen: Boolean(lightboxImageId),
    onSelectAll: () => selectAll(filteredImages.map((img) => img.id)),
    onClearSelection: clearSelection,
  });

  const selectedImages = useMemo(() => {
    const selectedSet = new Set(selectedIds);
    return filteredImages.filter((img) => selectedSet.has(img.id));
  }, [filteredImages, selectedIds]);

  const pipelineTargets = selectedImages.length > 0 ? selectedImages : filteredImages;

  return (
    <WorkbenchLayout
      header={
        <TitleBar
          filteredCount={filteredImages.length}
          firstFilteredId={filteredImages[0]?.id ?? null}
        />
      }
      subHeader={
        showFilterBar ? (
          <FilterBar
            availableExtensions={availableExtensions}
            availableAspectRatios={availableAspectRatios}
          />
        ) : null
      }
      sidebar={
        <FolderExplorer
          folders={folders}
          allTags={allTags}
          favoriteCount={favoriteCount}
          totalImageCount={allImages.length}
        />
      }
      main={<GalleryView images={filteredImages} />}
      inspector={<InspectorPanel />}
      floating={<BatchToolBar filteredImages={filteredImages} />}
      footer={
        <StatusBar
          totalCount={allImages.length}
          filteredCount={filteredImages.length}
          totalSizeFormatted={totalSizeFormatted}
        />
      }
      modals={
        <>
          <LightboxModal images={filteredImages.length > 0 ? filteredImages : allImages} />
          <PluginManagerModal selectedImages={pipelineTargets} />
          <PipelineModal targetImages={pipelineTargets} />
        </>
      }
    />
  );
};
