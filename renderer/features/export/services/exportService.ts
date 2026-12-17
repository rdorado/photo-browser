import type { ImageItem } from '@shared/types/media';
import { getDesktopBridge } from '@renderer/services/platform/desktopBridge';
import type { ExportManifestPayload } from '../types/exportTypes';

export async function exportSelectedManifest(selectedImages: ImageItem[]) {
  const payload: ExportManifestPayload = {
    exportedAt: new Date().toISOString(),
    count: selectedImages.length,
    items: selectedImages.map((img) => ({
      id: img.id,
      name: img.name,
      path: img.path,
      folder: img.folder,
      dimensions: `${img.width}x${img.height}`,
      sizeBytes: img.size,
    })),
  };

  const jsonContent = JSON.stringify(payload, null, 2);
  const suggestedName = `image-export-${Date.now()}.json`;

  return getDesktopBridge().fileSystem.exportManifest(suggestedName, jsonContent);
}
