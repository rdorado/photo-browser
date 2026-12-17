export const IPC_CHANNELS = {
  APP_GET_INFO: 'app:get-info',
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_MAXIMIZE: 'window:maximize',
  WINDOW_CLOSE: 'window:close',
  WINDOW_IS_MAXIMIZED: 'window:is-maximized',
  WINDOW_STATE_CHANGED: 'window:state-changed',

  FS_PICK_DIRECTORY: 'fs:pick-directory',
  FS_SCAN_DIRECTORY: 'fs:scan-directory',
  FS_LIST_DIRECTORIES: 'fs:list-directories',
  FS_EXPORT_MANIFEST: 'fs:export-manifest',

  PYTHON_GET_STATUS: 'python:get-status',
  PYTHON_RUN_JOB: 'python:run-job',

  PLUGIN_LIST: 'plugin:list',
  PLUGIN_TOGGLE: 'plugin:toggle',
  PLUGIN_EXECUTE: 'plugin:execute',

  WORKER_PROGRESS: 'worker:progress',
} as const;

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];
