export interface ExportManifestPayload {
  exportedAt: string;
  count: number;
  items: Array<{
    id: string;
    name: string;
    path: string;
    folder: string;
    dimensions: string;
    sizeBytes: number;
  }>;
}
