import { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, Notification, protocol, shell } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import type { AppData } from '../src/types/app';
import { configureGpuAcceleration } from './gpu';
import { createAudioStreamResponse, resolveSafeTrackPath, scanMusicDirectory } from './music';
import { FileDataStore, isValidAppData } from './storage';

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'radin-media',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
    },
  },
]);

app.setName('RadinsApp');
configureGpuAcceleration(app);

let mainWindow: BrowserWindow | null = null;
let store: FileDataStore | null = null;

function getStore(): FileDataStore {
  if (!store) {
    store = new FileDataStore(app.getPath('userData'));
  }
  return store;
}

/**
 * Resolves the offline `music` folder:
 * - Local repo (`npm start` / `npm run dev`): `<repo>/music` right next to `electron/` and `src/`.
 * - AppImage: `music/` next to the AppImage if present, otherwise `~/Music/RadinsApp`.
 * - Installed `.deb`: `~/Music/RadinsApp` (writable on Linux without root permissions).
 */
function getMusicDirectory(): string {
  if (app.isPackaged) {
    if (process.env.APPIMAGE) {
      const besideAppImage = path.join(path.dirname(process.env.APPIMAGE), 'music');
      if (fs.existsSync(besideAppImage)) return besideAppImage;
    }
    try {
      return path.join(app.getPath('music'), 'RadinsApp');
    } catch {
      return path.join(app.getPath('userData'), 'music');
    }
  }
  return path.resolve(__dirname, '..', 'music');
}

function getIconPath(): string | undefined {
  const candidate = path.join(__dirname, '..', 'assets', 'icon.png');
  return fs.existsSync(candidate) ? candidate : undefined;
}

function createWindow(): void {
  Menu.setApplicationMenu(null);

  const isDark = nativeTheme.shouldUseDarkColors;
  const iconPath = getIconPath();

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 920,
    minHeight: 620,
    title: "Radin's App",
    backgroundColor: isDark ? '#1e1e1e' : '#f6f5f4',
    frame: false,
    autoHideMenuBar: true,
    show: true,
    ...(iconPath ? { icon: iconPath } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    mainWindow?.focus();
  });

  const emitWindowState = () => {
    if (!mainWindow) return;
    mainWindow.webContents.send(
      'window:maximized-changed',
      mainWindow.isMaximized() || mainWindow.isFullScreen(),
    );
  };

  mainWindow.on('maximize', emitWindowState);
  mainWindow.on('unmaximize', emitWindowState);
  mainWindow.on('enter-full-screen', emitWindowState);
  mainWindow.on('leave-full-screen', emitWindowState);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  const devUrl =
    process.env.VITE_DEV_SERVER_URL ||
    (process.argv.includes('--dev') ? 'http://localhost:5173' : undefined);
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

function registerIpcHandlers(): void {
  ipcMain.handle('data:load', () => {
    return getStore().load();
  });

  ipcMain.handle('data:save', (_event, data: AppData) => {
    return getStore().save(data);
  });

  ipcMain.handle('data:info', () => {
    const s = getStore();
    return {
      isDesktop: true,
      filePath: s.filePath,
      directory: s.directory,
    };
  });

  ipcMain.handle('data:openFolder', async () => {
    const s = getStore();
    fs.mkdirSync(s.directory, { recursive: true });
    await shell.openPath(s.directory);
  });

  ipcMain.handle('data:export', async (_event, data: AppData) => {
    if (!mainWindow) return { canceled: true };
    const dateStamp = new Date().toISOString().slice(0, 10);
    const result = await dialog.showSaveDialog(mainWindow, {
      title: "Export Radin's App Backup",
      defaultPath: `radins-app-backup-${dateStamp}.json`,
      filters: [{ name: 'JSON Backup', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }
    fs.writeFileSync(result.filePath, JSON.stringify(data, null, 2), 'utf-8');
    return { canceled: false, filePath: result.filePath };
  });

  ipcMain.handle('data:import', async () => {
    if (!mainWindow) return { canceled: true };
    const result = await dialog.showOpenDialog(mainWindow, {
      title: "Import Radin's App Backup",
      filters: [{ name: 'JSON Backup', extensions: ['json'] }],
      properties: ['openFile'],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true };
    }
    try {
      const raw = fs.readFileSync(result.filePaths[0], 'utf-8');
      const parsed: unknown = JSON.parse(raw);
      if (!isValidAppData(parsed)) {
        return { canceled: false, error: "Selected file is not a valid Radin's App backup." };
      }
      getStore().save(parsed);
      return { canceled: false, data: parsed };
    } catch {
      return { canceled: false, error: 'Failed to read or parse the backup file.' };
    }
  });

  ipcMain.handle('theme:setOverlay', (_event, isDark: boolean) => {
    nativeTheme.themeSource = isDark ? 'dark' : 'light';
    if (!mainWindow) return;
    mainWindow.setBackgroundColor(isDark ? '#1e1e1e' : '#f6f5f4');
  });

  ipcMain.handle('notify:show', (_event, title: string, body: string) => {
    if (Notification.isSupported()) {
      const iconPath = getIconPath();
      const notification = new Notification({
        title,
        body,
        ...(iconPath ? { icon: iconPath } : {}),
      });
      notification.show();
    }
  });

  ipcMain.handle('music:scan', () => {
    return scanMusicDirectory(getMusicDirectory());
  });

  ipcMain.handle('music:openFolder', async () => {
    const dir = getMusicDirectory();
    fs.mkdirSync(dir, { recursive: true });
    await shell.openPath(dir);
  });

  ipcMain.handle('window:minimize', () => {
    mainWindow?.minimize();
  });

  ipcMain.handle('window:toggleMaximize', () => {
    if (!mainWindow) return false;
    if (mainWindow.isFullScreen()) {
      mainWindow.setFullScreen(false);
      return false;
    }
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
      return false;
    }
    mainWindow.maximize();
    return true;
  });

  ipcMain.handle('window:close', () => {
    mainWindow?.close();
  });

  ipcMain.handle('window:isMaximized', () => {
    if (!mainWindow) return false;
    return mainWindow.isMaximized() || mainWindow.isFullScreen();
  });
}

function registerMediaProtocol(): void {
  protocol.handle('radin-media', (request) => {
    const url = new URL(request.url);
    if (url.hostname !== 'track') {
      return new Response('Not found', { status: 404 });
    }
    const encodedId = url.pathname.replace(/^\/+/, '');
    const resolved = resolveSafeTrackPath(getMusicDirectory(), encodedId);
    if (!resolved) {
      return new Response('Track not found', { status: 404 });
    }
    return createAudioStreamResponse(resolved, request.headers.get('range'));
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  void app.whenReady().then(() => {
    registerMediaProtocol();
    registerIpcHandlers();
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
