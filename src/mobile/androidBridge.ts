import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';
import { Share } from '@capacitor/share';
import type { AppData, RadinDesktopApi } from '../types/app';

const KEY = 'radins-app-data-v1';

function pickBackup(): ReturnType<RadinDesktopApi['importBackup']> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.oncancel = () => resolve({ canceled: true });
    input.onchange = async () => {
      try {
        const data = JSON.parse(await input.files![0].text());
        if (data?.schemaVersion !== 1 || !data.settings || !Array.isArray(data.todo?.tasks) || !Array.isArray(data.todo?.lists)) {
          throw new Error('invalid');
        }
        resolve({ canceled: false, data });
      } catch {
        resolve({ canceled: false, error: 'Selected file is not a valid backup.' });
      }
    };
    input.click();
  });
}

/** Gives the shared app the same storage API on Android that Electron gives it on Ubuntu. */
export function installAndroidBridge() {
  if (!Capacitor.isNativePlatform()) return;
  window.radinApi = {
    platform: 'android',
    loadData: async () => {
      const { value } = await Preferences.get({ key: KEY });
      return value ? (JSON.parse(value) as AppData) : null;
    },
    saveData: async (data) => {
      const savedAt = new Date().toISOString();
      await Preferences.set({ key: KEY, value: JSON.stringify({ ...data, updatedAt: savedAt }) });
      return { savedAt };
    },
    getStorageInfo: async () => ({ isDesktop: false, filePath: 'Private app storage on this phone', directory: 'App storage' }),
    openDataFolder: async () => {},
    exportBackup: async (data) => {
      const path = `radins-app-backup-${new Date().toISOString().slice(0, 10)}.json`;
      const { uri } = await Filesystem.writeFile({ path, data: JSON.stringify(data, null, 2), directory: Directory.Cache, encoding: Encoding.UTF8 });
      try {
        await Share.share({ title: path, files: [uri] });
      } catch {
        return { canceled: true };
      }
      return { canceled: false, filePath: path };
    },
    importBackup: pickBackup,
    setTitleBarTheme: async () => {},
    showNotification: async (title, body) => {
      const { display } = await LocalNotifications.requestPermissions();
      if (display !== 'granted') return;
      await LocalNotifications.schedule({ notifications: [{ id: Date.now() % 2147483647, title, body }] });
    },
    scanMusic: async () => {
      throw new Error('Music is not part of the Android app');
    },
    openMusicFolder: async () => {},
  };
}
