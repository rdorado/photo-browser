import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import type { PythonStatusInfo } from '../../../shared/types/ipc';
import type { ImageItem, ScanResult } from '../../../shared/types/media';
import { getAppPaths, resolveAppFolder } from '../paths';
import { toMediaAssetUrl } from '../protocol';
import { nativeScanDirectory } from './nativeScanner';

const execFileAsync = promisify(execFile);

interface PythonCandidate {
  cmd: string;
  prefixArgs: string[];
}

function getPythonCandidates(): PythonCandidate[] {
  if (process.platform === 'win32') {
    return [
      { cmd: 'python', prefixArgs: [] },
      { cmd: 'py', prefixArgs: ['-3'] },
      { cmd: 'python3', prefixArgs: [] },
    ];
  }
  return [
    { cmd: 'python3', prefixArgs: [] },
    { cmd: 'python', prefixArgs: [] },
  ];
}

class PythonBridgeService {
  private resolvedCandidate: PythonCandidate | null = null;

  private async resolvePython(): Promise<PythonCandidate | null> {
    if (this.resolvedCandidate) return this.resolvedCandidate;

    for (const candidate of getPythonCandidates()) {
      try {
        await execFileAsync(candidate.cmd, [...candidate.prefixArgs, '--version'], {
          timeout: 3000,
          env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
        });
        this.resolvedCandidate = candidate;
        return candidate;
      } catch {
        // Try next candidate
      }
    }
    return null;
  }

  async getStatus(): Promise<PythonStatusInfo> {
    const { pythonScriptPath } = getAppPaths();
    const scriptAvailable = fs.existsSync(pythonScriptPath);
    const python = await this.resolvePython();

    if (!python || !scriptAvailable) {
      return {
        status: 'connected',
        executable: 'node-native',
        scriptAvailable,
        message: 'Using native Node.js scanner',
      };
    }

    return {
      status: 'connected',
      executable: python.cmd,
      scriptAvailable,
      message: 'Python bridge ready',
    };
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

    let rawResult: ScanResult | null = null;
    const python = fs.existsSync(pythonScriptPath) ? await this.resolvePython() : null;

    if (python) {
      try {
        const { stdout } = await execFileAsync(
          python.cmd,
          [...python.prefixArgs, pythonScriptPath, '--action', 'scan', '--path', absPath],
          {
            maxBuffer: 1024 * 1024 * 16,
            timeout: 12000,
            env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
          }
        );
        rawResult = JSON.parse(stdout) as ScanResult;
      } catch {
        rawResult = null;
      }
    }

    if (!rawResult || rawResult.status !== 'success') {
      rawResult = await nativeScanDirectory(absPath);
    }

    const normalizedImages: ImageItem[] = (rawResult.images || []).map((img) => {
      const resolvedPath = path.isAbsolute(img.path)
        ? path.resolve(img.path)
        : path.resolve(absPath, img.path);
      return {
        ...img,
        path: resolvedPath,
        url: toMediaAssetUrl(resolvedPath),
        kind: img.extension === 'svg' ? 'vector' : 'raster',
      };
    });

    return {
      ...rawResult,
      status: 'success',
      targetDirectory: absPath,
      images: normalizedImages,
      totalImages: normalizedImages.length,
    };
  }

  async runAction(action: string, targetPath: string): Promise<unknown> {
    const { pythonScriptPath } = getAppPaths();
    const absPath = resolveAppFolder(targetPath);
    const python = fs.existsSync(pythonScriptPath) ? await this.resolvePython() : null;

    if (!python) {
      return nativeScanDirectory(absPath);
    }

    const { stdout } = await execFileAsync(
      python.cmd,
      [...python.prefixArgs, pythonScriptPath, '--action', action, '--path', absPath],
      {
        maxBuffer: 1024 * 1024 * 16,
        timeout: 12000,
        env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
      }
    );

    return JSON.parse(stdout);
  }
}

export const pythonBridge = new PythonBridgeService();
