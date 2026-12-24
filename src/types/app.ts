import type { DiaryData } from './diary';
import type { SortOption, TodoData } from './todo';

export type ThemePreference = 'system' | 'light' | 'dark';

export type ModuleId = 'todo' | 'diary';

export interface AppSettings {
  theme: ThemePreference;
  deadlineNotifications: boolean;
  defaultSort: SortOption;
  showCompletedInline: boolean;
}

export interface AppData {
  schemaVersion: 1;
  updatedAt: string;
  settings: AppSettings;
  todo: TodoData;
  diary: DiaryData;
}

export interface StorageInfo {
  isDesktop: boolean;
  filePath: string;
  directory: string;
}

export interface RadinDesktopApi {
  loadData: () => Promise<AppData | null>;
  saveData: (data: AppData) => Promise<{ savedAt: string }>;
  getStorageInfo: () => Promise<StorageInfo>;
  openDataFolder: () => Promise<void>;
  exportBackup: (data: AppData) => Promise<{ canceled: boolean; filePath?: string }>;
  importBackup: () => Promise<{ canceled: boolean; data?: AppData; error?: string }>;
  setTitleBarTheme: (isDark: boolean) => Promise<void>;
  showNotification: (title: string, body: string) => Promise<void>;
  platform: string;
}

declare global {
  interface Window {
    radinApi?: RadinDesktopApi;
  }
}
