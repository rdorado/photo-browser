import fs from 'fs/promises';
import path from 'path';
import { BrowserWindow, dialog, ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../../shared/ipc/channels';
import type { ExportManifestResult } from '../../../shared/types/ipc';
import type { DirectoryListing, ScanResult } from '../../../shared/types/media';
import { getAppPaths, resolveAppFolder } from '../paths';
import { pythonBridge } from '../services/pythonBridge';

export function registerFileSystemHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.FS_PICK_DIRECTORY, async (event): Promise<string | null> => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showOpenDialog(win ?? undefined!, {
      properties: ['openDirectory'],
      title: 'Select Image Folder',
    });

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0];
  });

  ipcMain.handle(
    IPC_CHANNELS.FS_SCAN_DIRECTORY,
    async (_event, folderPath: string): Promise<ScanResult> => {
      const target = folderPath || './public/sample_images';
      return pythonBridge.scanDirectory(target);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.FS_LIST_DIRECTORIES,
    async (_event, rootDir?: string): Promise<DirectoryListing> => {
      const { appRootDir } = getAppPaths();
      const absPath = resolveAppFolder(rootDir || './public/sample_images');
      const entries = await fs.readdir(absPath, { withFileTypes: true });
      const folders = entries
        .filter((entry) => entry.isDirectory())
        .map((dir) => ({
          name: dir.name,
          path: path.join(absPath, dir.name),
        }));

      return {
        currentDir: path.relative(appRootDir, absPath) || absPath,
        folders,
      };
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.FS_EXPORT_MANIFEST,
    async (event, suggestedName: string, content: string): Promise<ExportManifestResult> => {
      const win = BrowserWindow.fromWebContents(event.sender);
      const { canceled, filePath } = await dialog.showSaveDialog(win ?? undefined!, {
        title: 'Export Image Manifest',
        defaultPath: suggestedName,
        filters: [{ name: 'JSON Manifest', extensions: ['json'] }],
      });

      if (canceled || !filePath) {
        return { saved: false };
      }

      await fs.writeFile(filePath, content, 'utf-8');
      return {
        saved: true,
        filePath,
        bytesWritten: Buffer.byteLength(content, 'utf-8'),
      };
    }
  );
}
