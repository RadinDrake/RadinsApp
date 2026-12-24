import { app, BrowserWindow, dialog, ipcMain, Notification, shell } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import type { AppData } from '../src/types/app';
import { FileDataStore, isValidAppData } from './storage';

app.setName('RadinsApp');
if (process.platform === 'win32') {
  app.setAppUserModelId('com.radin.radinsapp');
}

let mainWindow: BrowserWindow | null = null;
let store: FileDataStore | null = null;

function getStore(): FileDataStore {
  if (!store) {
    store = new FileDataStore(app.getPath('userData'));
  }
  return store;
}

function getTitleBarOverlayOptions(isDark: boolean) {
  return {
    color: isDark ? '#1c1c1e' : '#f3f3f3',
    symbolColor: isDark ? '#f4f4f5' : '#18181b',
    height: 44,
  };
}

function createWindow(): void {
  const isWindows = process.platform === 'win32';

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 920,
    minHeight: 620,
    title: "Radin's App",
    backgroundColor: '#f3f3f3',
    show: true,
    ...(isWindows
      ? {
          titleBarStyle: 'hidden' as const,
          titleBarOverlay: getTitleBarOverlayOptions(false),
        }
      : {}),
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

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL || (process.argv.includes('--dev') ? 'http://localhost:5173' : undefined);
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
        return { canceled: false, error: 'Selected file is not a valid Radin\'s App backup.' };
      }
      getStore().save(parsed);
      return { canceled: false, data: parsed };
    } catch {
      return { canceled: false, error: 'Failed to read or parse the backup file.' };
    }
  });

  ipcMain.handle('theme:setOverlay', (_event, isDark: boolean) => {
    if (!mainWindow) return;
    mainWindow.setBackgroundColor(isDark ? '#1c1c1e' : '#f3f3f3');
    if (process.platform === 'win32' && typeof mainWindow.setTitleBarOverlay === 'function') {
      mainWindow.setTitleBarOverlay(getTitleBarOverlayOptions(isDark));
    }
  });

  ipcMain.handle('notify:show', (_event, title: string, body: string) => {
    if (Notification.isSupported()) {
      const notification = new Notification({ title, body });
      notification.show();
    }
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
