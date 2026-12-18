import React, { useEffect, useState } from 'react';
import { CheckCircle2, ImageOff, Info, Star } from 'lucide-react';
import type { ImageItem } from '@shared/types/media';
import styles from './ImageCard.module.css';

interface ImageCardProps {
  image: ImageItem;
  isSelected: boolean;
  onSelect: (id: string, multi: boolean) => void;
  onOpenLightbox: (id: string) => void;
  onOpenInspector: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

export const ImageCard: React.FC<ImageCardProps> = React.memo(
  ({ image, isSelected, onSelect, onOpenLightbox, onOpenInspector, onToggleFavorite }) => {
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
      setHasError(false);
    }, [image.url]);

    return (
      <article
        onClick={(e) => onSelect(image.id, e.ctrlKey || e.metaKey || e.shiftKey)}
        onDoubleClick={() => onOpenLightbox(image.id)}
        className={`${styles.card} ${isSelected ? styles.cardSelected : ''}`}
      >
        <div className={styles.thumbWrap}>
          {hasError ? (
            <div className={styles.errorFallback} title={`Unable to load ${image.name}`}>
              <ImageOff size={22} />
            </div>
          ) : (
            <img
              src={image.url}
              alt={image.name}
              decoding="async"
              className={styles.thumbImg}
              onError={() => setHasError(true)}
            />
          )}

          <div className={`${styles.selectBadge} ${isSelected ? styles.selectBadgeActive : ''}`}>
            <CheckCircle2 size={13} />
          </div>

          <div className={styles.quickActions}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(image.id);
              }}
              className={`${styles.overlayBtn} ${image.favorite ? styles.overlayBtnFav : ''}`}
              title="Toggle Favorite"
            >
              <Star size={12} fill={image.favorite ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenInspector(image.id);
              }}
              className={styles.overlayBtn}
              title="Inspect Metadata"
            >
              <Info size={12} />
            </button>
          </div>

          <div className={styles.hoverMeta}>
            <span className={styles.metaPill}>
              {image.width} × {image.height}
            </span>
            <span className={styles.metaPill}>{image.extension}</span>
          </div>
        </div>

        <div className={styles.footer}>
          <div className={styles.titleRow}>
            <span className={styles.name} title={image.name}>
              {image.name}
            </span>
            {image.favorite && (
              <Star size={12} fill="currentColor" className={styles.favStar} />
            )}
          </div>

          <div className={styles.subRow}>
            <span>{image.sizeFormatted}</span>
            <span className={styles.aspectChip}>{image.aspectRatio}</span>
          </div>
        </div>
      </article>
    );
  }
);

ImageCard.displayName = 'ImageCard';
