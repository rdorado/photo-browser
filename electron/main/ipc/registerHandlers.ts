import { registerFileSystemHandlers } from './fileSystemHandlers';
import { registerPluginHandlers } from './pluginHandlers';
import { registerPythonHandlers } from './pythonHandlers';
import { registerWindowHandlers } from './windowHandlers';

export function registerAllIpcHandlers(): void {
  registerWindowHandlers();
  registerFileSystemHandlers();
  registerPythonHandlers();
  registerPluginHandlers();
}
