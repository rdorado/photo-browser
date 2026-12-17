import React, { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Info,
  Pause,
  Play,
  RotateCcw,
  Star,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ImageItem } from '@shared/types/media';
import { useRasterStore } from '../state/useRasterStore';
import styles from './LightboxModal.module.css';

interface LightboxModalProps {
  images: ImageItem[];
}

export const LightboxModal: React.FC<LightboxModalProps> = ({ images }) => {
  const lightboxImageId = useRasterStore((s) => s.lightboxImageId);
  const setLightboxImageId = useRasterStore((s) => s.setLightboxImageId);
  const isSlideshowPlaying = useRasterStore((s) => s.isSlideshowPlaying);
  const setSlideshowPlaying = useRasterStore((s) => s.setSlideshowPlaying);
  const slideshowIntervalSec = useRasterStore((s) => s.slideshowIntervalSec);
  const setSlideshowIntervalSec = useRasterStore((s) => s.setSlideshowIntervalSec);
  const toggleFavorite = useRasterStore((s) => s.toggleFavorite);

  const [zoomLevel, setZoomLevel] = useState(1);
  const [showInfo, setShowInfo] = useState(true);

  const currentIndex = images.findIndex((img) => img.id === lightboxImageId);
  const currentImage = currentIndex >= 0 ? images[currentIndex] : null;

  const handleNext = useCallback(() => {
    if (images.length === 0) return;
    const nextIdx = (currentIndex + 1) % images.length;
    setLightboxImageId(images[nextIdx].id);
  }, [currentIndex, images, setLightboxImageId]);

  const handlePrev = useCallback(() => {
    if (images.length === 0) return;
    const prevIdx = (currentIndex - 1 + images.length) % images.length;
    setLightboxImageId(images[prevIdx].id);
  }, [currentIndex, images, setLightboxImageId]);

  const handleClose = useCallback(() => {
    setLightboxImageId(null);
  }, [setLightboxImageId]);

  useEffect(() => {
    setZoomLevel(1);
  }, [lightboxImageId]);

  useEffect(() => {
    if (!currentImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') handleNext();
      else if (e.key === 'ArrowLeft') handlePrev();
      else if (e.key === 'Escape') handleClose();
      else if (e.key === ' ') {
        e.preventDefault();
        setSlideshowPlaying(!isSlideshowPlaying);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentImage, handleNext, handlePrev, handleClose, isSlideshowPlaying, setSlideshowPlaying]);

  useEffect(() => {
    if (!isSlideshowPlaying || !currentImage) return;
    const timer = window.setInterval(handleNext, slideshowIntervalSec * 1000);
    return () => window.clearInterval(timer);
  }, [isSlideshowPlaying, slideshowIntervalSec, handleNext, currentImage]);

  if (!currentImage) return null;

  return (
    <div className={styles.modal} role="dialog" aria-modal="true" aria-label={currentImage.name}>
      <div className={styles.topBar}>
        <div className={styles.titleGroup}>
          <span className={styles.imageName}>{currentImage.name}</span>
          <span className={styles.counter}>
            {currentIndex + 1} / {images.length}
          </span>
        </div>

        <div className={styles.centerBar}>
          <button
            type="button"
            onClick={() => setZoomLevel((z) => Math.max(0.5, z - 0.25))}
            className={styles.ctrlBtn}
            title="Zoom Out"
          >
            <ZoomOut size={15} />
          </button>
          <span className={styles.zoomText}>{Math.round(zoomLevel * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoomLevel((z) => Math.min(3, z + 0.25))}
            className={styles.ctrlBtn}
            title="Zoom In"
          >
            <ZoomIn size={15} />
          </button>
          <button
            type="button"
            onClick={() => setZoomLevel(1)}
            className={styles.ctrlBtn}
            title="Reset Zoom"
          >
            <RotateCcw size={14} />
          </button>

          <span className={styles.divider} />

          <button
            type="button"
            onClick={() => setSlideshowPlaying(!isSlideshowPlaying)}
            className={`${styles.ctrlBtn} ${isSlideshowPlaying ? styles.ctrlBtnPlaying : ''}`}
            title={isSlideshowPlaying ? 'Pause Slideshow' : 'Play Slideshow'}
          >
            {isSlideshowPlaying ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
          </button>

          <select
            value={slideshowIntervalSec}
            onChange={(e) => setSlideshowIntervalSec(Number(e.target.value))}
            className={styles.intervalSelect}
          >
            <option value={2}>2s</option>
            <option value={3}>3s</option>
            <option value={5}>5s</option>
            <option value={10}>10s</option>
          </select>
        </div>

        <div className={styles.rightActions}>
          <button
            type="button"
            onClick={() => toggleFavorite(currentImage.id)}
            className={`${styles.actionBtn} ${currentImage.favorite ? styles.actionBtnFav : ''}`}
            title="Toggle Favorite"
          >
            <Star size={16} fill={currentImage.favorite ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={() => setShowInfo(!showInfo)}
            className={`${styles.actionBtn} ${showInfo ? styles.actionBtnActive : ''}`}
            title="Toggle EXIF Overlay"
          >
            <Info size={16} />
          </button>
          <button
            type="button"
            onClick={handleClose}
            className={styles.actionBtn}
            title="Close Lightbox (Esc)"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      <div className={styles.viewport}>
        <button
          type="button"
          onClick={handlePrev}
          className={`${styles.navArrow} ${styles.navPrev}`}
          title="Previous Image"
        >
          <ChevronLeft size={22} />
        </button>

        <button
          type="button"
          onClick={handleNext}
          className={`${styles.navArrow} ${styles.navNext}`}
          title="Next Image"
        >
          <ChevronRight size={22} />
        </button>

        <div className={styles.imageWrap} style={{ transform: `scale(${zoomLevel})` }}>
          <img src={currentImage.url} alt={currentImage.name} className={styles.image} />
        </div>

        {showInfo && (
          <div className={styles.infoBar}>
            <span>
              <strong>{currentImage.name}</strong> ({currentImage.width}×{currentImage.height} •{' '}
              {currentImage.aspectRatio})
            </span>
            <span className={styles.infoMeta}>
              <span>{currentImage.sizeFormatted}</span>
              {currentImage.exif?.camera && (
                <span className={styles.cameraText}>
                  <Camera size={12} />
                  {currentImage.exif.camera} • {currentImage.exif.aperture} •{' '}
                  {currentImage.exif.shutterSpeed}
                </span>
              )}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
