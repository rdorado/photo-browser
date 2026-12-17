import fs from 'fs';
import path from 'path';
import { app } from 'electron';

export interface AppPaths {
  appRootDir: string;
  unpackedRootDir: string;
  distDir: string;
  preloadPath: string;
  pythonScriptPath: string;
  sampleImagesDir: string;
}

export function getAppPaths(): AppPaths {
  const appRootDir = app.isPackaged ? app.getAppPath() : process.cwd();
  const unpackedRootDir = appRootDir.endsWith('.asar')
    ? appRootDir.replace(/\.asar$/, '.asar.unpacked')
    : appRootDir;

  const distDir = path.join(appRootDir, 'dist');
  const preloadPath = path.join(__dirname, '../preload/index.cjs');

  const unpackedPython = path.join(unpackedRootDir, 'python_backend.py');
  const pythonScriptPath = fs.existsSync(unpackedPython)
    ? unpackedPython
    : path.join(appRootDir, 'python_backend.py');

  const sampleImagesDir = resolveAppFolder('./public/sample_images', appRootDir, unpackedRootDir);

  return {
    appRootDir,
    unpackedRootDir,
    distDir,
    preloadPath,
    pythonScriptPath,
    sampleImagesDir,
  };
}

export function resolveAppFolder(
  folderPath: string,
  appRootDir?: string,
  unpackedRootDir?: string
): string {
  const root = appRootDir ?? (app.isPackaged ? app.getAppPath() : process.cwd());
  const unpacked =
    unpackedRootDir ?? (root.endsWith('.asar') ? root.replace(/\.asar$/, '.asar.unpacked') : root);

  if (path.isAbsolute(folderPath)) {
    return path.normalize(folderPath);
  }

  const candidate = path.resolve(root, folderPath);
  if (fs.existsSync(candidate)) {
    return candidate;
  }

  const unpackedCandidate = path.resolve(unpacked, folderPath);
  if (fs.existsSync(unpackedCandidate)) {
    return unpackedCandidate;
  }

  return candidate;
}
