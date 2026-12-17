import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import type { PythonStatusInfo } from '../../../shared/types/ipc';
import type { ImageItem, ScanResult } from '../../../shared/types/media';
import { getAppPaths, resolveAppFolder } from '../paths';
import { toMediaAssetUrl } from '../protocol';

const execFileAsync = promisify(execFile);

class PythonBridgeService {
  private readonly executable = process.platform === 'win32' ? 'python' : 'python3';

  async getStatus(): Promise<PythonStatusInfo> {
    const { pythonScriptPath } = getAppPaths();
    const scriptAvailable = fs.existsSync(pythonScriptPath);

    try {
      await execFileAsync(this.executable, ['--version'], { timeout: 3000 });
      return {
        status: scriptAvailable ? 'connected' : 'error',
        executable: this.executable,
        scriptAvailable,
        message: scriptAvailable ? 'Python bridge ready' : 'python_backend.py not found',
      };
    } catch (err) {
      return {
        status: 'error',
        executable: this.executable,
        scriptAvailable,
        message: err instanceof Error ? err.message : 'Python runtime unavailable',
      };
    }
  }

  async scanDirectory(folderPath: string): Promise<ScanResult> {
    const { pythonScriptPath } = getAppPaths();
    const absPath = resolveAppFolder(folderPath);

    if (!fs.existsSync(absPath)) {
      return {
        status: 'error',
        totalImages: 0,
        targetDirectory: absPath,
        images: [],
        error: `Directory does not exist: ${folderPath}`,
      };
    }

    const { stdout } = await execFileAsync(
      this.executable,
      [pythonScriptPath, '--action', 'scan', '--path', absPath],
      { maxBuffer: 1024 * 1024 * 16 }
    );

    const parsed = JSON.parse(stdout) as ScanResult;
    const normalizedImages: ImageItem[] = (parsed.images || []).map((img) => {
      const resolvedPath = path.isAbsolute(img.path) ? img.path : path.resolve(absPath, img.path);
      return {
        ...img,
        path: resolvedPath,
        url: toMediaAssetUrl(resolvedPath),
        kind: img.extension === 'svg' ? 'vector' : 'raster',
      };
    });

    return {
      ...parsed,
      targetDirectory: absPath,
      images: normalizedImages,
      totalImages: normalizedImages.length,
    };
  }

  async runAction(action: string, targetPath: string): Promise<unknown> {
    const { pythonScriptPath } = getAppPaths();
    const absPath = resolveAppFolder(targetPath);

    const { stdout } = await execFileAsync(
      this.executable,
      [pythonScriptPath, '--action', action, '--path', absPath],
      { maxBuffer: 1024 * 1024 * 16 }
    );

    return JSON.parse(stdout);
  }
}

export const pythonBridge = new PythonBridgeService();
