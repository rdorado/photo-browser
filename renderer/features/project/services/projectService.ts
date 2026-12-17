import type { FolderNode, ImageItem } from '@shared/types/media';
import { getDesktopBridge } from '@renderer/services/platform/desktopBridge';

const VALID_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/bmp',
  'image/avif',
]);

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function buildFolderTree(images: ImageItem[]): FolderNode[] {
  const counts = new Map<string, number>();
  for (const img of images) {
    counts.set(img.folder, (counts.get(img.folder) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, count]) => ({
      name,
      path: name,
      count,
      children: [],
    }));
}

export function parseBrowserFileList(files: FileList): ImageItem[] {
  const validFiles = Array.from(files).filter(
    (f) =>
      VALID_IMAGE_TYPES.has(f.type) ||
      /\.(jpg|jpeg|png|webp|gif|svg|bmp|tiff|avif)$/i.test(f.name)
  );

  return validFiles.map((file, idx) => {
    const relPath = file.webkitRelativePath || file.name;
    const parts = relPath.split('/');
    const folderName = parts.length > 1 ? parts[parts.length - 2] : 'Local';
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const url = URL.createObjectURL(file);

    return {
      id: `local-${idx}-${file.name}`,
      name: file.name,
      path: relPath,
      url,
      folder: folderName,
      size: file.size,
      sizeFormatted: formatBytes(file.size),
      extension: ext,
      kind: ext === 'svg' ? 'vector' : 'raster',
      modifiedAt: new Date(file.lastModified).toISOString(),
      width: 1920,
      height: 1080,
      aspectRatio: '16:9',
      aspectRatioVal: 1.77,
      exif: {
        camera: 'Local PC Import',
        lens: 'Default Lens',
        iso: 200,
        aperture: 'f/2.8',
        shutterSpeed: '1/500s',
        focalLength: '35mm',
        colorSpace: 'sRGB',
        flash: 'No Flash',
      },
      palette: ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'],
      tags: [folderName, ext, 'local-pc'],
    };
  });
}

export async function scanWorkspaceDirectory(folderPath: string) {
  const bridge = getDesktopBridge();
  return bridge.fileSystem.scanDirectory(folderPath);
}

export async function pickNativeDirectory(): Promise<string | null> {
  const bridge = getDesktopBridge();
  return bridge.fileSystem.pickDirectory();
}
