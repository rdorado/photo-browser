import { execFile } from 'child_process';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';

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

function resolveSafeFolder(folderPath: string): string {
  const candidate = path.isAbsolute(folderPath)
    ? path.normalize(folderPath)
    : path.resolve(appRootDir, folderPath);
  return candidate;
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

app.get('/api/images', async (req, res) => {
  const targetFolder = (req.query.folder as string) || './public/sample_images';
  const absPath = resolveSafeFolder(targetFolder);

  if (!fs.existsSync(absPath)) {
    return res.status(404).json({ error: 'Directory does not exist', path: targetFolder });
  }

  try {
    const { stdout } = await execFileAsync(
      'python3',
      [pythonScriptPath, '--action', 'scan', '--path', absPath],
      { maxBuffer: 1024 * 1024 * 16 }
    );
    const data = JSON.parse(stdout);
    res.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Python scan failed';
    res.status(500).json({ error: 'Failed to scan folder with Python backend', details: message });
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
