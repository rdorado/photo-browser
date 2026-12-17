import fs from 'fs';
import path from 'path';
import { net, protocol } from 'electron';
import { pathToFileURL } from 'url';

export const MEDIA_SCHEME = 'media-asset';

const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.svg',
  '.bmp',
  '.tiff',
  '.avif',
]);

export function registerMediaProtocolPrivileges(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: MEDIA_SCHEME,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        stream: true,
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
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return new Response('Unsupported media extension', { status: 403 });
      }

      if (!fs.existsSync(normalizedPath)) {
        return new Response('File not found', { status: 404 });
      }

      return net.fetch(pathToFileURL(normalizedPath).toString());
    } catch {
      return new Response('Invalid media request', { status: 400 });
    }
  });
}

export function toMediaAssetUrl(absoluteFilePath: string): string {
  return `${MEDIA_SCHEME}://local/?path=${encodeURIComponent(path.resolve(absoluteFilePath))}`;
}
