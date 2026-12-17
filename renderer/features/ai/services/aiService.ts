import type { ImageItem } from '@shared/types/media';
import type { AiTaggingSuggestion } from '../types/aiTypes';

export function buildLocalHeuristicTags(image: ImageItem): AiTaggingSuggestion {
  const tags = new Set<string>(image.tags || []);
  if (image.width > image.height) tags.add('landscape');
  if (image.height > image.width) tags.add('portrait');
  if (image.extension === 'svg') tags.add('vector');
  if (image.exif?.camera) tags.add(image.exif.camera.split(' ')[0].toLowerCase());

  return {
    assetId: image.id,
    suggestedTags: Array.from(tags),
    confidence: 0.9,
  };
}
