import type { AppData, StorageInfo } from '../types/app';
import type { DiaryData } from '../types/diary';

const LOCAL_STORAGE_KEY = 'radins-app-data-v1';

export function createDefaultDiaryData(): DiaryData {
  return {
    entries: [],
    includeTimestamps: true,
  };
}

export function createDefaultAppData(): AppData {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    updatedAt: now,
    settings: {
      theme: 'system',
      deadlineNotifications: true,
      defaultSort: 'deadline',
      showCompletedInline: true,
    },
    todo: {
      lists: [
        {
          id: 'list-personal',
          name: 'Personal',
          color: 'blue',
          createdAt: now,
        },
        {
          id: 'list-work',
          name: 'Work & Study',
          color: 'purple',
          createdAt: now,
        },
      ],
      tasks: [],
    },
    diary: createDefaultDiaryData(),
  };
}

function isValidRawData(value: unknown): value is Partial<AppData> & Pick<AppData, 'schemaVersion' | 'settings' | 'todo'> {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AppData>;
  return (
    candidate.schemaVersion === 1 &&
    Boolean(candidate.settings) &&
    Boolean(candidate.todo) &&
    Array.isArray(candidate.todo?.lists) &&
    Array.isArray(candidate.todo?.tasks)
  );
}

/**
 * Ensures older saved files (created before newer life modules like Diary)
 * load cleanly without losing any existing saved plans or settings.
 */
export function normalizeAppData(raw: Partial<AppData> & Pick<AppData, 'schemaVersion' | 'settings' | 'todo'>): AppData {
  const defaultDiary = createDefaultDiaryData();
  const rawDiary = raw.diary;
  const diary: DiaryData =
    rawDiary && typeof rawDiary === 'object' && Array.isArray(rawDiary.entries)
      ? {
          entries: rawDiary.entries,
          includeTimestamps:
            typeof rawDiary.includeTimestamps === 'boolean'
              ? rawDiary.includeTimestamps
              : defaultDiary.includeTimestamps,
        }
      : defaultDiary;

  return {
    schemaVersion: 1,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    settings: raw.settings,
    todo: raw.todo,
    diary,
  };
}

export async function loadAppData(): Promise<AppData> {
  if (window.radinApi) {
    const loaded = await window.radinApi.loadData();
    if (loaded && isValidRawData(loaded)) {
      return normalizeAppData(loaded);
    }
    const defaults = createDefaultAppData();
    await window.radinApi.saveData(defaults);
    return defaults;
  }

  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidRawData(parsed)) {
        return normalizeAppData(parsed);
      }
    }
  } catch {
    // Fall through to defaults
  }

  const defaults = createDefaultAppData();
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(defaults));
  } catch {
    // Ignore storage quota issues in browser fallback
  }
  return defaults;
}

export async function saveAppData(data: AppData): Promise<{ savedAt: string }> {
  if (window.radinApi) {
    return window.radinApi.saveData(data);
  }

  const savedAt = new Date().toISOString();
  const payload: AppData = { ...data, updatedAt: savedAt };
  window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
  return { savedAt };
}

export async function getStorageInfo(): Promise<StorageInfo> {
  if (window.radinApi) {
    return window.radinApi.getStorageInfo();
  }
  return {
    isDesktop: false,
    filePath: 'Browser localStorage (radins-app-data-v1)',
    directory: 'Browser storage',
  };
}
