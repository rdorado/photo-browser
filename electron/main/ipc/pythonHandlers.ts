import { ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../../shared/ipc/channels';
import { pythonBridge } from '../services/pythonBridge';

export function registerPythonHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.PYTHON_GET_STATUS, async () => {
    return pythonBridge.getStatus();
  });

  ipcMain.handle(
    IPC_CHANNELS.PYTHON_RUN_JOB,
    async (_event, action: string, targetPath: string) => {
      return pythonBridge.runAction(action, targetPath);
    }
  );
}
