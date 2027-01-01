import type { CustomizationData } from './customization';
import type { DiaryData } from './diary';
import type { FocusData } from './focus';
import type { HabitsData } from './habits';
import type { MusicData, MusicScanResult } from './music';
import type { SortOption, TodoData } from './todo';

export type ThemePreference = 'system' | 'light' | 'dark';

export type ModuleId = 'todo' | 'diary' | 'music' | 'focus' | 'habits';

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
  customization: CustomizationData;
  todo: TodoData;
  diary: DiaryData;
  music: MusicData;
  focus: FocusData;
  habits: HabitsData;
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
  scanMusic: () => Promise<MusicScanResult>;
  openMusicFolder: () => Promise<void>;
  minimizeWindow?: () => Promise<void>;
  toggleMaximizeWindow?: () => Promise<boolean>;
  closeWindow?: () => Promise<void>;
  isWindowMaximized?: () => Promise<boolean>;
  onWindowMaximizedChange?: (listener: (isMaximized: boolean) => void) => () => void;
  platform: string;
}

declare global {
  interface Window {
    radinApi?: RadinDesktopApi;
  }
}
