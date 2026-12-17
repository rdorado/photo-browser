import React, { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  FlipHorizontal,
  Maximize2,
  Palette,
  RotateCw,
  Sliders,
  Sparkles,
  Star,
  Tag,
  X,
} from 'lucide-react';
import { Badge } from '@renderer/components/Badge/Badge';
import { Button } from '@renderer/components/Button/Button';
import { buildLocalHeuristicTags } from '@renderer/features/ai/services/aiService';
import { VectorInspectorCard } from '@renderer/features/vector/components/VectorInspectorCard';
import { useRasterStore } from '../state/useRasterStore';
import styles from './InspectorPanel.module.css';

export const InspectorPanel: React.FC = () => {
  const inspectedImageId = useRasterStore((s) => s.inspectedImageId);
  const image = useRasterStore((s) =>
    s.images.find((item) => item.id === s.inspectedImageId) ?? null
  );
  const setInspectedImageId = useRasterStore((s) => s.setInspectedImageId);
  const updateImage = useRasterStore((s) => s.updateImage);
  const setLightboxImageId = useRasterStore((s) => s.setLightboxImageId);

  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [newTagInput, setNewTagInput] = useState('');
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);

  useEffect(() => {
    setRotation(0);
    setFlipH(false);
  }, [inspectedImageId]);

  if (!image) return null;

  const copyHex = (hex: string) => {
    navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1400);
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTagInput.trim();
    if (!trimmed) return;
    const current = image.tags || [];
    if (!current.includes(trimmed)) {
      updateImage({ ...image, tags: [...current, trimmed] });
    }
    setNewTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    updateImage({
      ...image,
      tags: (image.tags || []).filter((t) => t !== tagToRemove),
    });
  };

  const handleAutoSuggestTags = () => {
    const suggestion = buildLocalHeuristicTags(image);
    updateImage({ ...image, tags: suggestion.suggestedTags });
  };

  return (
    <aside className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <Sliders size={14} className={styles.accentIcon} />
          <span>Asset Inspector</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setInspectedImageId(null)}
          title="Close Inspector"
        >
          <X size={15} />
        </Button>
      </div>

      <div className={styles.body}>
        <div className={styles.previewBox}>
          <img
            src={image.url}
            alt={image.name}
            className={styles.previewImg}
            style={{
              transform: `rotate(${rotation}deg) scaleX(${flipH ? -1 : 1})`,
            }}
          />
          <div className={styles.previewControls}>
            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className={styles.previewBtn}
              title="Rotate 90°"
            >
              <RotateCw size={12} />
            </button>
            <button
              type="button"
              onClick={() => setFlipH((f) => !f)}
              className={styles.previewBtn}
              title="Flip Horizontal"
            >
              <FlipHorizontal size={12} />
            </button>
            <button
              type="button"
              onClick={() => setLightboxImageId(image.id)}
              className={`${styles.previewBtn} ${styles.previewBtnPrimary}`}
              title="Open Lightbox"
            >
              <Maximize2 size={12} />
            </button>
          </div>
        </div>

        <section className={styles.section}>
          <div className={styles.ratingRow}>
            <span>Rating</span>
            <div className={styles.stars}>
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= (image.rating || 0);
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() =>
                      updateImage({
                        ...image,
                        rating: star === image.rating ? 0 : star,
                      })
                    }
                    className={`${styles.starBtn} ${filled ? styles.starActive : ''}`}
                  >
                    <Star size={15} fill={filled ? 'currentColor' : 'none'} />
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <span>File Details</span>
            <Badge tone="accent">{image.extension.toUpperCase()}</Badge>
          </div>

          <div className={styles.detailsGrid}>
            <div>
              <span className={styles.fieldLabel}>Name</span>
              <span className={styles.fieldValue} title={image.name}>
                {image.name}
              </span>
            </div>
            <div>
              <span className={styles.fieldLabel}>Folder</span>
              <span className={styles.fieldValue}>{image.folder}</span>
            </div>
            <div>
              <span className={styles.fieldLabel}>Resolution</span>
              <span className={styles.monoValue}>
                {image.width} × {image.height}
              </span>
            </div>
            <div>
              <span className={styles.fieldLabel}>File Size</span>
              <span className={styles.monoValue}>{image.sizeFormatted}</span>
            </div>
            <div>
              <span className={styles.fieldLabel}>Aspect Ratio</span>
              <span className={styles.monoValue}>{image.aspectRatio}</span>
            </div>
            <div>
              <span className={styles.fieldLabel}>Modified</span>
              <span className={styles.monoValue}>
                {new Date(image.modifiedAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </section>

        {image.extension === 'svg' && <VectorInspectorCard assetId={image.id} url={image.url} />}

        {image.palette && image.palette.length > 0 && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <span className={styles.sectionTitle}>
                <Palette size={13} className={styles.accentIcon} />
                <span>Color Palette</span>
              </span>
            </div>

            <div className={styles.paletteRow}>
              {image.palette.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => copyHex(hex)}
                  className={styles.swatch}
                  style={{ backgroundColor: hex }}
                  title={`Copy ${hex}`}
                >
                  <span className={styles.swatchOverlay}>
                    {copiedHex === hex ? <Check size={12} /> : <Copy size={11} />}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {image.exif && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <span className={styles.sectionTitle}>
                <Camera size={13} className={styles.accentIcon} />
                <span>Camera EXIF</span>
              </span>
            </div>

            <div className={styles.detailsGrid}>
              <div className={styles.spanTwo}>
                <span className={styles.fieldLabel}>Camera Model</span>
                <span className={styles.fieldValue}>{image.exif.camera}</span>
              </div>
              <div className={styles.spanTwo}>
                <span className={styles.fieldLabel}>Lens</span>
                <span className={styles.fieldValue}>{image.exif.lens}</span>
              </div>
              <div>
                <span className={styles.fieldLabel}>Aperture</span>
                <span className={styles.monoValue}>{image.exif.aperture}</span>
              </div>
              <div>
                <span className={styles.fieldLabel}>Shutter</span>
                <span className={styles.monoValue}>{image.exif.shutterSpeed}</span>
              </div>
              <div>
                <span className={styles.fieldLabel}>ISO</span>
                <span className={styles.monoValue}>{image.exif.iso}</span>
              </div>
              <div>
                <span className={styles.fieldLabel}>Focal Length</span>
                <span className={styles.monoValue}>{image.exif.focalLength}</span>
              </div>
            </div>
          </section>
        )}

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionTitle}>
              <Tag size={13} className={styles.accentIcon} />
              <span>Tags</span>
            </span>
            <button type="button" onClick={handleAutoSuggestTags} className={styles.aiSuggestBtn}>
              <Sparkles size={11} />
              <span>Auto-Tag</span>
            </button>
          </div>

          <div className={styles.tagsList}>
            {(image.tags || []).map((t) => (
              <span key={t} className={styles.tagChip}>
                <span>{t}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveTag(t)}
                  className={styles.tagRemove}
                  title={`Remove ${t}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <form onSubmit={handleAddTag} className={styles.tagForm}>
            <input
              type="text"
              value={newTagInput}
              onChange={(e) => setNewTagInput(e.target.value)}
              placeholder="Add tag..."
              className={styles.input}
            />
            <Button type="submit" variant="primary" size="sm">
              Add
            </Button>
          </form>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <span>Notes &amp; Annotation</span>
          </div>
          <textarea
            rows={3}
            value={image.notes || ''}
            onChange={(e) => updateImage({ ...image, notes: e.target.value })}
            placeholder="Write notes about location, shoot context, ideas..."
            className={styles.textarea}
          />
        </section>
      </div>
    </aside>
  );
};
