import fs from 'fs';
import fsPromises from 'fs/promises';
import path from 'path';
import { protocol } from 'electron';

export const MEDIA_SCHEME = 'media-asset';

const MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.bmp': 'image/bmp',
  '.tiff': 'image/tiff',
  '.tif': 'image/tiff',
  '.avif': 'image/avif',
};

export function registerMediaProtocolPrivileges(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: MEDIA_SCHEME,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        stream: true,
        corsEnabled: true,
        bypassCSP: true,
      },
    },
  ]);
}

export function registerMediaProtocolHandler(): void {
  protocol.handle(MEDIA_SCHEME, async (request) => {
    try {
      const parsedUrl = new URL(request.url);
      const rawPath = parsedUrl.searchParams.get('path');
      if (!rawPath) {
        return new Response('Missing path parameter', { status: 400 });
      }

      const normalizedPath = path.resolve(rawPath);
      const ext = path.extname(normalizedPath).toLowerCase();
      const mimeType = MIME_TYPES[ext];
      if (!mimeType) {
        return new Response('Unsupported media extension', { status: 403 });
      }

      if (!fs.existsSync(normalizedPath)) {
        return new Response('File not found', { status: 404 });
      }

      const fileBuffer = await fsPromises.readFile(normalizedPath);
      return new Response(new Uint8Array(fileBuffer), {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'Content-Length': String(fileBuffer.byteLength),
          'Cache-Control': 'no-cache',
        },
      });
    } catch {
      return new Response('Invalid media request', { status: 400 });
    }
  });
}

export function toMediaAssetUrl(absoluteFilePath: string): string {
  return `${MEDIA_SCHEME}://local/?path=${encodeURIComponent(path.resolve(absoluteFilePath))}`;
}
