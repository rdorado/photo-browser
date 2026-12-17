# Local Image Browser

A production-structured **Electron + React + TypeScript** desktop application for browsing, inspecting, filtering, and processing local raster and vector image directories. It runs natively as a sandboxed Electron desktop app (using IPC, `contextBridge`, a custom `media-asset://` local file protocol, Node `worker_threads`, and a Python CLI scanner) and also includes a standalone web-preview server (`server.ts`) for browser-based development.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Directory Structure](#directory-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Running the Application](#running-the-application)
- [Debugging Guide](#debugging-guide)
- [Building for Production](#building-for-production)
- [Packaging and Distribution](#packaging-and-distribution)
- [Available Scripts](#available-scripts)

---

## Architecture Overview

- **Electron Main (`electron/main/`)**: Manages single-instance locking, frameless `BrowserWindow` lifecycle (`windowManager.ts`), the privileged `media-asset://` local asset protocol (`protocol.ts`), modular IPC handlers (`electron/main/ipc/*`), safe `execFile` Python scanning (`pythonBridge.ts`), Node `worker_threads` background execution (`workerPool.ts`), and the extensible plugin host (`pluginHost.ts`).
- **Preload Bridge (`electron/preload/index.ts`)**: Exposes a strictly typed `window.desktopAPI` contract via `contextBridge` with `nodeIntegration: false`, `contextIsolation: true`, and `sandbox: true`.
- **Shared Contracts (`shared/`)**: Defines strongly typed IPC channel names (`IPC_CHANNELS`) and domain types (`ImageItem`, `PluginManifest`, `DesktopAPI`) shared across Main, Preload, and Renderer.
- **Renderer (`renderer/`)**: Feature-based React 18 UI (`project`, `raster`, `vector`, `graph`, `plugins`, `export`, `ai`) powered by **Zustand** stores, CSS custom property design tokens (`dark` / `light` themes), and scoped **CSS Modules** (`*.module.css`) with zero CSS utility frameworks.
- **Platform Bridge (`renderer/services/platform/`)**: Automatically selects `window.desktopAPI` inside Electron or falls back to `webBridge.ts` (`/api/*`) when running in a standard browser.

---

## Directory Structure

```text
├── electron/
│   ├── main/
│   │   ├── index.ts                 # Electron app entry point & lifecycle
│   │   ├── paths.ts                 # Dev vs packaged ASAR/unpacked path helpers
│   │   ├── protocol.ts              # media-asset:// local file protocol handler
│   │   ├── windowManager.ts         # BrowserWindow creation & navigation guards
│   │   ├── ipc/                     # Modular ipcMain handlers (window, fs, python, plugins)
│   │   └── services/                # pythonBridge, workerPool, pluginHost
│   └── preload/
│       └── index.ts                 # contextBridge exposing window.desktopAPI
├── shared/
│   ├── ipc/channels.ts              # Typed IPC channel constants
│   └── types/                       # Shared media, plugin, and DesktopAPI types
├── renderer/
│   ├── main.tsx                     # Renderer entry importing theme & global styles
│   ├── App.tsx                      # Root component
│   ├── views/                       # BrowserWorkbenchView
│   ├── layouts/WorkbenchLayout/     # Desktop shell (TitleBar, Sidebar, Canvas, Inspector, StatusBar)
│   ├── components/                  # Reusable primitives (Button, TreeView, Badge)
│   ├── features/                    # Feature modules (project, raster, vector, graph, plugins, export, ai)
│   ├── services/platform/           # Electron IPC vs Web HTTP adapter
│   ├── stores/                      # Global theme store (useThemeStore)
│   ├── hooks/                       # useDebouncedValue, useKeyboardShortcuts
│   └── styles/                      # variables.css, themes/dark.css, themes/light.css, global.css
├── public/sample_images/            # Built-in sample image gallery
├── python_backend.py                # Recursive image header & metadata scanner CLI
├── server.ts                        # Express + Vite host for web preview mode
├── forge.config.cjs                 # Electron Forge ASAR & zip maker configuration
└── vite.config.ts                   # Vite bundler config (base: './', CSS Modules camelCase)
```

---

## Prerequisites

- **Node.js**: `v18.0.0` or higher (recommended `v18` or `v20`)
- **Python 3**: Required for `python_backend.py` directory scanning (`python3` on macOS/Linux, `python` on Windows)
- **npm**: Package manager for installing dependencies and running workspace scripts

---

## Installation

1. Clone or download the repository.
2. Install Node dependencies:

```bash
npm install
```

3. Verify TypeScript types across `electron/`, `shared/`, `renderer/`, and `server.ts`:

```bash
npm run lint
```

---

## Running the Application

### 1. Electron Desktop Mode (Live Renderer Dev Server)

Run the Vite/Express dev server in one terminal so the renderer is served on `http://localhost:3000`:

```bash
npm run dev
```

In a second terminal, build the Electron main/preload bundles and launch Electron pointed at the dev server via `ELECTRON_RENDERER_URL`:

```bash
npm run build:electron
ELECTRON_RENDERER_URL=http://localhost:3000 npx electron .
```

> **Windows (PowerShell)**:
> ```powershell
> npm run build:electron
> $env:ELECTRON_RENDERER_URL="http://localhost:3000"; npx electron .
> ```

### 2. Electron Desktop Mode (Packaged / Local `dist/` Assets)

To build both the Vite renderer (`dist/`) and Electron bundles (`dist-electron/`) and launch Electron loading local `dist/index.html`:

```bash
npm run build:renderer && npm run build:electron
npx electron .
```

### 3. Web Preview Mode (Browser Only)

Starts the Express + Vite middleware server on port `3000` without launching Electron (automatically uses `webBridge.ts` for `/api/*` endpoints and browser `webkitdirectory` folder picking):

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Debugging Guide

### Debugging the Electron Main Process

Start Electron with Node's V8 inspector attached:

```bash
npm run build:electron
ELECTRON_RENDERER_URL=http://localhost:3000 npx electron --inspect=9229 .
```

- Use `--inspect-brk=9229` to pause execution on the first line of `dist-electron/main/index.cjs` (sourcemaps are enabled by default in `build:electron`).
- Attach from **Chrome DevTools** (`chrome://inspect` -> *Open dedicated DevTools for Node*) or add a VS Code `.vscode/launch.json` configuration:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Attach to Electron Main",
      "type": "node",
      "request": "attach",
      "port": 9229,
      "sourceMaps": true,
      "outFiles": ["${workspaceFolder}/dist-electron/**/*.cjs"]
    }
  ]
}
```

### Debugging the Renderer & Preload Scripts

- **Open DevTools in Electron**: Press `Ctrl+Shift+I` (Windows/Linux) or `Cmd+Opt+I` (macOS) while the app window is focused, or temporarily call `win.webContents.openDevTools({ mode: 'detach' })` inside `electron/main/windowManager.ts`.
- **Inspect `window.desktopAPI`**: In the Renderer DevTools console, evaluate `window.desktopAPI` to verify `contextBridge` exposure. In Web Preview mode, `window.desktopAPI` is `undefined` and `getDesktopBridge()` uses `webBridge.ts`.
- **Inspect Custom Protocol (`media-asset://`)**: In the Renderer Network tab, local files loaded by Electron appear as `media-asset://local/?path=...`. If an image returns `403` or `404`, check the extension allowlist and path resolution in `electron/main/protocol.ts`.

### Debugging Worker Threads & Plugins

- Worker jobs (`electron/main/services/workerPool.ts`) run in Node `worker_threads` and stream `WorkerProgressEvent` updates over `IPC_CHANNELS.WORKER_PROGRESS`.
- To inspect plugin execution payloads or errors, log inside `electron/main/services/pluginHost.ts` or check the status banner at the bottom of the **Plugins** and **Pipeline** modals.

### Debugging the Python Backend Standalone

Test `python_backend.py` directly from the terminal without Electron or Express:

```bash
python3 python_backend.py --action scan --path ./public/sample_images
```

Verify that valid JSON (`status`, `totalImages`, `images`) is printed to `stdout` and no warnings pollute `stdout` (which would break `JSON.parse` in `pythonBridge.ts` / `server.ts`).

---

## Building for Production

Run the full production build (Renderer + Electron Main/Preload + Web Preview Server):

```bash
npm run build
```

This generates:
- `dist/` — Vite production renderer bundle (`base: './'`)
- `dist/server.cjs` — Bundled Express web-preview server
- `dist-electron/main/index.cjs` — Bundled Electron main process (with sourcemap)
- `dist-electron/preload/index.cjs` — Bundled Electron preload script (with sourcemap)

To run the compiled web-preview server:

```bash
npm run start
```

---

## Packaging and Distribution

Electron Forge (`forge.config.cjs`) packages `dist/`, `dist-electron/`, `node_modules/`, `python_backend.py`, and `public/` while unpacking `python_backend.py` and `public/**` out of `app.asar` so the Python subprocess can read them directly on disk.

### 1. Package the Application

Builds the renderer and Electron bundles, then creates an unpacked application directory under `out/`:

```bash
npm run package
```

### 2. Make Distributables

Generates platform-specific zip archives (`@electron-forge/maker-zip`) for `darwin`, `linux`, or `win32`:

```bash
npm run make
```

### 3. Publish Distributables

```bash
npm run publish
```

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the Express + Vite web preview server on `http://localhost:3000` |
| `npm run build` | Builds renderer (`dist/`), Electron main/preload (`dist-electron/`), and server (`dist/server.cjs`) |
| `npm run build:renderer` | Builds the Vite React renderer into `dist/` |
| `npm run build:electron` | Bundles `electron/main/index.ts` and `electron/preload/index.ts` into `dist-electron/` |
| `npm run build:server` | Bundles `server.ts` into `dist/server.cjs` |
| `npm run start` | Runs the compiled web preview server (`node dist/server.cjs`) |
| `npm run preview` | Serves the built `dist/` folder using Vite preview |
| `npm run clean` | Removes `dist/`, `dist-electron/`, and `server.cjs` |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) across all workspaces |
| `npm run package` / `npm run forge:package` | Builds renderer + Electron and packages via Electron Forge |
| `npm run make` / `npm run forge:make` | Builds renderer + Electron and creates distributables via Electron Forge |
| `npm run publish` / `npm run forge:publish` | Publishes packaged artifacts via Electron Forge |
