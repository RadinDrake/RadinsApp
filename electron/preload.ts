import { contextBridge, ipcRenderer } from 'electron';
import type { AppData, RadinDesktopApi } from '../src/types/app';

const api: RadinDesktopApi = {
  loadData: () => ipcRenderer.invoke('data:load'),
  saveData: (data: AppData) => ipcRenderer.invoke('data:save', data),
  getStorageInfo: () => ipcRenderer.invoke('data:info'),
  openDataFolder: () => ipcRenderer.invoke('data:openFolder'),
  exportBackup: (data: AppData) => ipcRenderer.invoke('data:export', data),
  importBackup: () => ipcRenderer.invoke('data:import'),
  setTitleBarTheme: (isDark: boolean) => ipcRenderer.invoke('theme:setOverlay', isDark),
  showNotification: (title: string, body: string) => ipcRenderer.invoke('notify:show', title, body),
  scanMusic: () => ipcRenderer.invoke('music:scan'),
  openMusicFolder: () => ipcRenderer.invoke('music:openFolder'),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximizeWindow: () => ipcRenderer.invoke('window:toggleMaximize'),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  isWindowMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  onWindowMaximizedChange: (listener: (isMaximized: boolean) => void) => {
    const wrapped = (_event: Electron.IpcRendererEvent, maximized: boolean) => {
      listener(maximized);
    };
    ipcRenderer.on('window:maximized-changed', wrapped);
    return () => {
      ipcRenderer.removeListener('window:maximized-changed', wrapped);
    };
  },
  platform: process.platform,
};

contextBridge.exposeInMainWorld('radinApi', api);
