import React, { useCallback, useMemo, useState } from 'react';
import { Camera, FolderOpen, Info, Maximize2, Star } from 'lucide-react';
import type { ImageItem } from '@shared/types/media';
import { useProjectStore } from '@renderer/features/project/state/useProjectStore';
import { useRasterStore } from '../state/useRasterStore';
import { ImageCard } from './ImageCard';
import styles from './GalleryView.module.css';

interface GalleryViewProps {
  images: ImageItem[];
}

const GRID_SIZE_CLASSES: Record<number, string> = {
  1: styles.gridSize1,
  2: styles.gridSize2,
  3: styles.gridSize3,
  4: styles.gridSize4,
};

export const GalleryView: React.FC<GalleryViewProps> = ({ images }) => {
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const importBrowserFiles = useProjectStore((s) => s.importBrowserFiles);

  const selectedIds = useRasterStore((s) => s.selectedIds);
  const viewMode = useRasterStore((s) => s.viewMode);
  const gridSize = useRasterStore((s) => s.gridSize);
  const toggleSelectImage = useRasterStore((s) => s.toggleSelectImage);
  const setLightboxImageId = useRasterStore((s) => s.setLightboxImageId);
  const setInspectedImageId = useRasterStore((s) => s.setInspectedImageId);
  const toggleFavorite = useRasterStore((s) => s.toggleFavorite);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const handleSelect = useCallback(
    (id: string, multi: boolean) => toggleSelectImage(id, multi),
    [toggleSelectImage]
  );

  const handleOpenLightbox = useCallback(
    (id: string) => setLightboxImageId(id),
    [setLightboxImageId]
  );

  const handleOpenInspector = useCallback(
    (id: string) => setInspectedImageId(id),
    [setInspectedImageId]
  );

  const handleToggleFavorite = useCallback(
    (id: string) => toggleFavorite(id),
    [toggleFavorite]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      importBrowserFiles(e.dataTransfer.files);
    }
  };

  if (images.length === 0) {
    return (
      <main
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`${styles.emptyState} ${isDraggingOver ? styles.emptyStateDragging : ''}`}
      >
        <FolderOpen size={48} strokeWidth={1.25} className={styles.emptyIcon} />
        <h3 className={styles.emptyTitle}>No Images in Selected View</h3>
        <p className={styles.emptyDesc}>
          Drop any local folder here, or click &quot;Open Local Folder&quot; in the toolbar to scan
          your disk.
        </p>
        <span className={styles.supportedBadge}>
          Supported: JPG, PNG, WEBP, GIF, SVG, BMP, TIFF, AVIF
        </span>
      </main>
    );
  }

  return (
    <main
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`${styles.canvas} ${isDraggingOver ? styles.canvasDragging : ''}`}
    >
      {isDraggingOver && (
        <div className={styles.dropOverlay}>
          <FolderOpen size={40} />
          <span>Drop Folder to Load Images Instantly</span>
        </div>
      )}

      {viewMode === 'grid' && (
        <div className={`${styles.grid} ${GRID_SIZE_CLASSES[gridSize] ?? styles.gridSize2}`}>
          {images.map((img) => (
            <ImageCard
              key={img.id}
              image={img}
              isSelected={selectedSet.has(img.id)}
              onSelect={handleSelect}
              onOpenLightbox={handleOpenLightbox}
              onOpenInspector={handleOpenInspector}
              onToggleFavorite={handleToggleFavorite}
            />
          ))}
        </div>
      )}

      {viewMode === 'masonry' && (
        <div className={styles.masonry}>
          {images.map((img) => {
            const isSelected = selectedSet.has(img.id);
            return (
              <div
                key={img.id}
                onClick={(e) => handleSelect(img.id, e.ctrlKey || e.metaKey || e.shiftKey)}
                onDoubleClick={() => handleOpenLightbox(img.id)}
                className={`${styles.masonryItem} ${isSelected ? styles.masonryItemSelected : ''}`}
              >
                <img src={img.url} alt={img.name} decoding="async" className={styles.masonryImg} />
                <div className={styles.masonryOverlay}>
                  <div className={styles.masonryTop}>
                    <span className={styles.masonryName}>{img.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFavorite(img.id);
                      }}
                      className={`${styles.masonryFavBtn} ${
                        img.favorite ? styles.masonryFavBtnActive : ''
                      }`}
                    >
                      <Star size={12} fill="currentColor" />
                    </button>
                  </div>
                  <div className={styles.masonryBottom}>
                    <span>
                      {img.width}×{img.height} ({img.aspectRatio})
                    </span>
                    <span>{img.sizeFormatted}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'list' && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr className={styles.tableHeadRow}>
                <th>Sel</th>
                <th>Preview</th>
                <th>Filename</th>
                <th>Dimensions</th>
                <th>Aspect</th>
                <th>File Size</th>
                <th>Folder</th>
                <th>Camera EXIF</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {images.map((img) => {
                const isSelected = selectedSet.has(img.id);
                return (
                  <tr
                    key={img.id}
                    onClick={(e) => handleSelect(img.id, e.ctrlKey || e.metaKey || e.shiftKey)}
                    onDoubleClick={() => handleOpenLightbox(img.id)}
                    className={`${styles.tableRow} ${isSelected ? styles.tableRowSelected : ''}`}
                  >
                    <td>
                      <input type="checkbox" checked={isSelected} readOnly />
                    </td>
                    <td>
                      <div className={styles.listThumb}>
                        <img src={img.url} alt={img.name} className={styles.listThumbImg} />
                      </div>
                    </td>
                    <td>
                      <div className={styles.listNameCell}>
                        <span>{img.name}</span>
                        {img.favorite && (
                          <Star size={12} fill="currentColor" className={styles.favIcon} />
                        )}
                      </div>
                    </td>
                    <td className={styles.monoCell}>
                      {img.width} × {img.height}
                    </td>
                    <td className={styles.monoCell}>{img.aspectRatio}</td>
                    <td className={styles.monoCell}>{img.sizeFormatted}</td>
                    <td>
                      <span className={styles.folderTag}>{img.folder}</span>
                    </td>
                    <td>
                      {img.exif?.camera ? (
                        <span className={styles.cameraCell}>
                          <Camera size={12} />
                          {img.exif.camera}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <div className={styles.listActions}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleFavorite(img.id);
                          }}
                          className={styles.listActionBtn}
                          title="Toggle Favorite"
                        >
                          <Star
                            size={13}
                            fill={img.favorite ? 'currentColor' : 'none'}
                            className={img.favorite ? styles.favIcon : undefined}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenInspector(img.id);
                          }}
                          className={styles.listActionBtn}
                          title="Inspect Metadata"
                        >
                          <Info size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenLightbox(img.id);
                          }}
                          className={styles.listActionBtn}
                          title="Open Lightbox"
                        >
                          <Maximize2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
};
