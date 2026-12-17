export interface ExifData {
  camera: string;
  lens: string;
  iso: number;
  aperture: string;
  shutterSpeed: string;
  focalLength: string;
  colorSpace: string;
  flash: string;
  gps?: {
    lat: number;
    lng: number;
  };
}

export type MediaKind = 'raster' | 'vector';

export interface ImageItem {
  id: string;
  name: string;
  path: string;
  url: string;
  folder: string;
  size: number;
  sizeFormatted: string;
  extension: string;
  kind?: MediaKind;
  modifiedAt: string;
  width: number;
  height: number;
  aspectRatio: string;
  aspectRatioVal: number;
  exif?: ExifData;
  palette?: string[];
  tags?: string[];
  notes?: string;
  rating?: number;
  favorite?: boolean;
}

export type ViewMode = 'grid' | 'masonry' | 'list';

export type SortField = 'name' | 'date' | 'size' | 'dimensions' | 'extension';
export type SortOrder = 'asc' | 'desc';

export interface FilterState {
  selectedExtension: string;
  minWidth: number;
  aspectRatioFilter: string;
  favoritesOnly: boolean;
}

export interface FolderNode {
  name: string;
  path: string;
  count: number;
  children: FolderNode[];
}

export interface ScanResult {
  status: 'success' | 'error';
  totalImages: number;
  targetDirectory: string;
  images: ImageItem[];
  error?: string;
}

export interface DirectoryEntry {
  name: string;
  path: string;
}

export interface DirectoryListing {
  currentDir: string;
  folders: DirectoryEntry[];
}
