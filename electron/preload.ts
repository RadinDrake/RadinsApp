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
  platform: process.platform,
};

contextBridge.exposeInMainWorld('radinApi', api);
