import { ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../../shared/ipc/channels';
import type { PluginExecutionRequest } from '../../../shared/types/plugin';
import { pluginHost } from '../services/pluginHost';

export function registerPluginHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.PLUGIN_LIST, () => {
    return pluginHost.listPlugins();
  });

  ipcMain.handle(
    IPC_CHANNELS.PLUGIN_TOGGLE,
    (_event, pluginId: string, enabled: boolean) => {
      return pluginHost.togglePlugin(pluginId, enabled);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.PLUGIN_EXECUTE,
    async (event, request: PluginExecutionRequest) => {
      return pluginHost.executePlugin(request, (progressEvent) => {
        if (!event.sender.isDestroyed()) {
          event.sender.send(IPC_CHANNELS.WORKER_PROGRESS, progressEvent);
        }
      });
    }
  );
}
