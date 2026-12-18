import { execFile } from 'child_process';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import { nativeScanDirectory } from './electron/main/services/nativeScanner';

const execFileAsync = promisify(execFile);

const app = express();
const PORT = 3000;

const currentDir =
  typeof __dirname !== 'undefined'
    ? __dirname
    : path.dirname(fileURLToPath(import.meta.url));

const distPath =
  fs.existsSync(path.join(currentDir, 'index.html')) && currentDir.endsWith('dist')
    ? currentDir
    : path.join(process.cwd(), 'dist');

const appRootDir =
  fs.existsSync(path.join(currentDir, 'index.html')) && currentDir.endsWith('dist')
    ? path.dirname(currentDir)
    : process.cwd();

const pythonScriptPath = path.join(appRootDir, 'python_backend.py');

const ASSET_MIME_TYPES: Record<string, string> = {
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

function resolveSafeFolder(folderPath: string): string {
  return path.isAbsolute(folderPath)
    ? path.normalize(folderPath)
    : path.resolve(appRootDir, folderPath);
}

function toWebAssetUrl(absFilePath: string): string {
  const publicRoot = path.resolve(appRootDir, 'public');
  const resolved = path.resolve(absFilePath);
  const relToPublic = path.relative(publicRoot, resolved);
  if (relToPublic && !relToPublic.startsWith('..') && !path.isAbsolute(relToPublic)) {
    return `/public/${relToPublic.replace(/\\/g, '/')}`;
  }
  return `/api/asset?path=${encodeURIComponent(resolved)}`;
}

async function runPythonScan(absPath: string) {
  const candidates =
    process.platform === 'win32'
      ? [
          { cmd: 'python', args: [pythonScriptPath, '--action', 'scan', '--path', absPath] },
          { cmd: 'py', args: ['-3', pythonScriptPath, '--action', 'scan', '--path', absPath] },
          { cmd: 'python3', args: [pythonScriptPath, '--action', 'scan', '--path', absPath] },
        ]
      : [
          { cmd: 'python3', args: [pythonScriptPath, '--action', 'scan', '--path', absPath] },
          { cmd: 'python', args: [pythonScriptPath, '--action', 'scan', '--path', absPath] },
        ];

  for (const candidate of candidates) {
    try {
      const { stdout } = await execFileAsync(candidate.cmd, candidate.args, {
        maxBuffer: 1024 * 1024 * 16,
        timeout: 12000,
        env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
      });
      const parsed = JSON.parse(stdout);
      if (parsed && parsed.status === 'success') {
        return parsed;
      }
    } catch {
      // Try next Python executable or fall back to native scanner
    }
  }
  return null;
}

app.use(express.json({ limit: '5mb' }));
app.use('/public', express.static(path.join(appRootDir, 'public')));

app.get('/api/health', (_req, res) => {
  res.json({
    platform: 'web',
    status: 'ok',
    pythonAvailable: fs.existsSync(pythonScriptPath),
  });
});

app.get('/api/asset', (req, res) => {
  const rawPath = req.query.path as string | undefined;
  if (!rawPath) {
    return res.status(400).json({ error: 'Missing path query parameter' });
  }

  const normalized = path.resolve(rawPath);
  const ext = path.extname(normalized).toLowerCase();
  const mimeType = ASSET_MIME_TYPES[ext];
  if (!mimeType) {
    return res.status(403).json({ error: 'Unsupported media extension' });
  }

  if (!fs.existsSync(normalized)) {
    return res.status(404).json({ error: 'File not found' });
  }

  res.setHeader('Content-Type', mimeType);
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(normalized);
});

app.get('/api/images', async (req, res) => {
  const targetFolder = (req.query.folder as string) || './public/sample_images';
  const absPath = resolveSafeFolder(targetFolder);

  if (!fs.existsSync(absPath)) {
    return res.status(404).json({ error: 'Directory does not exist', path: targetFolder });
  }

  try {
    let data = fs.existsSync(pythonScriptPath) ? await runPythonScan(absPath) : null;
    if (!data) {
      data = await nativeScanDirectory(absPath);
    }

    const images = (data.images || []).map((img: { path: string; extension?: string }) => {
      const resolvedPath = path.isAbsolute(img.path)
        ? path.resolve(img.path)
        : path.resolve(absPath, img.path);
      return {
        ...img,
        path: resolvedPath,
        url: toWebAssetUrl(resolvedPath),
        kind: img.extension === 'svg' ? 'vector' : 'raster',
      };
    });

    res.json({
      ...data,
      status: 'success',
      targetDirectory: absPath,
      totalImages: images.length,
      images,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Directory scan failed';
    res.status(500).json({ error: 'Failed to scan folder', details: message });
  }
});

app.get('/api/directories', (req, res) => {
  const rootDir = (req.query.dir as string) || './public/sample_images';
  const absPath = resolveSafeFolder(rootDir);

  if (!fs.existsSync(absPath)) {
    return res.status(404).json({ error: 'Directory not found' });
  }

  try {
    const entries = fs.readdirSync(absPath, { withFileTypes: true });
    const folders = entries
      .filter((entry) => entry.isDirectory())
      .map((dir) => ({
        name: dir.name,
        path: path.relative(appRootDir, path.join(absPath, dir.name)).replace(/\\/g, '/'),
      }));

    res.json({
      currentDir: path.relative(appRootDir, absPath).replace(/\\/g, '/'),
      folders,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to list directories';
    res.status(500).json({ error: message });
  }
});

async function startWebPreviewServer(): Promise<void> {
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    !fs.existsSync(path.join(process.cwd(), 'renderer/App.tsx'));

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Web preview server running on http://0.0.0.0:${PORT}`);
  });
}

startWebPreviewServer();
