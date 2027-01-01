import type { AppData, StorageInfo } from '../types/app';
import type { DiaryData } from '../types/diary';
import type { FocusData } from '../types/focus';
import type { HabitColor, HabitsData, HabitSchedule } from '../types/habits';
import type { MusicData } from '../types/music';
import {
  createDefaultCustomizationData,
  normalizeCustomizationData,
} from '../utils/themeEngine';

const LOCAL_STORAGE_KEY = 'radins-app-data-v1';

export function createDefaultDiaryData(): DiaryData {
  return {
    entries: [],
    includeTimestamps: true,
  };
}

export function createDefaultMusicData(): MusicData {
  return {
    lastTrackId: null,
    lastPosition: 0,
    shuffle: false,
    repeat: 'off',
    volume: 0.85,
    muted: false,
    likedTrackIds: [],
  };
}

export function createDefaultFocusData(): FocusData {
  return {
    preset: '25-5',
    customFocusMinutes: 30,
    customBreakMinutes: 5,
    selectedTaskId: null,
    sessions: [],
  };
}

export function createDefaultHabitsData(): HabitsData {
  return {
    habits: [],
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
    customization: createDefaultCustomizationData(),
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
    music: createDefaultMusicData(),
    focus: createDefaultFocusData(),
    habits: createDefaultHabitsData(),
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
 * Ensures older saved files (created before newer life modules like Diary or Music)
 * load cleanly without losing any existing saved plans, diary entries, or settings.
 */
export function normalizeAppData(raw: Partial<AppData> & Pick<AppData, 'schemaVersion' | 'settings' | 'todo'>): AppData {
  const defaultDiary = createDefaultDiaryData();
  const rawDiary = raw.diary;
  const diary: DiaryData =
    rawDiary && typeof rawDiary === 'object' && Array.isArray(rawDiary.entries)
      ? {
          entries: rawDiary.entries.map((e) => ({
            id: e.id,
            date: e.date,
            content: typeof e.content === 'string' ? e.content : '',
            lessonOfTheDay: typeof e.lessonOfTheDay === 'string' ? e.lessonOfTheDay : '',
            additionsCount: typeof e.additionsCount === 'number' ? e.additionsCount : 0,
            createdAt: e.createdAt,
            updatedAt: e.updatedAt,
          })),
          includeTimestamps:
            typeof rawDiary.includeTimestamps === 'boolean'
              ? rawDiary.includeTimestamps
              : defaultDiary.includeTimestamps,
        }
      : defaultDiary;

  const defaultMusic = createDefaultMusicData();
  const rawMusic = raw.music;
  const music: MusicData =
    rawMusic && typeof rawMusic === 'object'
      ? {
          lastTrackId: typeof rawMusic.lastTrackId === 'string' ? rawMusic.lastTrackId : null,
          lastPosition:
            typeof rawMusic.lastPosition === 'number' && Number.isFinite(rawMusic.lastPosition) && rawMusic.lastPosition >= 0
              ? rawMusic.lastPosition
              : 0,
          shuffle: typeof rawMusic.shuffle === 'boolean' ? rawMusic.shuffle : defaultMusic.shuffle,
          repeat:
            rawMusic.repeat === 'off' || rawMusic.repeat === 'all' || rawMusic.repeat === 'one'
              ? rawMusic.repeat
              : defaultMusic.repeat,
          volume:
            typeof rawMusic.volume === 'number' && Number.isFinite(rawMusic.volume)
              ? Math.max(0, Math.min(1, rawMusic.volume))
              : defaultMusic.volume,
          muted: typeof rawMusic.muted === 'boolean' ? rawMusic.muted : defaultMusic.muted,
          likedTrackIds: Array.isArray(rawMusic.likedTrackIds)
            ? rawMusic.likedTrackIds.filter((id): id is string => typeof id === 'string')
            : [],
        }
      : defaultMusic;

  const defaultFocus = createDefaultFocusData();
  const rawFocus = raw.focus;
  const focus: FocusData =
    rawFocus && typeof rawFocus === 'object'
      ? {
          preset:
            rawFocus.preset === '25-5' || rawFocus.preset === '50-10' || rawFocus.preset === 'custom'
              ? rawFocus.preset
              : defaultFocus.preset,
          customFocusMinutes:
            typeof rawFocus.customFocusMinutes === 'number' &&
            Number.isFinite(rawFocus.customFocusMinutes) &&
            rawFocus.customFocusMinutes >= 1
              ? Math.min(180, Math.round(rawFocus.customFocusMinutes))
              : defaultFocus.customFocusMinutes,
          customBreakMinutes:
            typeof rawFocus.customBreakMinutes === 'number' &&
            Number.isFinite(rawFocus.customBreakMinutes) &&
            rawFocus.customBreakMinutes >= 1
              ? Math.min(60, Math.round(rawFocus.customBreakMinutes))
              : defaultFocus.customBreakMinutes,
          selectedTaskId:
            typeof rawFocus.selectedTaskId === 'string' ? rawFocus.selectedTaskId : null,
          sessions: Array.isArray(rawFocus.sessions) ? rawFocus.sessions : [],
        }
      : defaultFocus;

  const validHabitColors = new Set<HabitColor>([
    'orange',
    'emerald',
    'blue',
    'purple',
    'amber',
    'rose',
  ]);
  const defaultHabits = createDefaultHabitsData();
  const rawHabits = raw.habits;
  const habits: HabitsData =
    rawHabits && typeof rawHabits === 'object' && Array.isArray(rawHabits.habits)
      ? {
          habits: rawHabits.habits
            .filter((h) => h && typeof h.id === 'string' && typeof h.name === 'string')
            .map((h) => {
              const rawSched = h.schedule as Partial<HabitSchedule> | undefined;
              const type =
                rawSched?.type === 'daily' ||
                rawSched?.type === 'weekdays' ||
                rawSched?.type === 'custom-days' ||
                rawSched?.type === 'weekly-target'
                  ? rawSched.type
                  : 'daily';
              const schedule: HabitSchedule =
                type === 'custom-days'
                  ? {
                      type,
                      daysOfWeek: Array.isArray(rawSched?.daysOfWeek)
                        ? rawSched.daysOfWeek.filter(
                            (d): d is number => typeof d === 'number' && d >= 0 && d <= 6,
                          )
                        : [1, 3, 5],
                    }
                  : type === 'weekly-target'
                    ? {
                        type,
                        timesPerWeek:
                          typeof rawSched?.timesPerWeek === 'number' &&
                          Number.isFinite(rawSched.timesPerWeek)
                            ? Math.max(1, Math.min(7, Math.round(rawSched.timesPerWeek)))
                            : 3,
                      }
                    : { type };

              return {
                id: h.id,
                name: h.name,
                color: validHabitColors.has(h.color) ? h.color : 'orange',
                schedule,
                completedDates: Array.isArray(h.completedDates)
                  ? [...new Set(h.completedDates.filter((d): d is string => typeof d === 'string'))]
                  : [],
                createdAt: typeof h.createdAt === 'string' ? h.createdAt : new Date().toISOString(),
              };
            }),
        }
      : defaultHabits;

  const customization = normalizeCustomizationData(raw.customization);

  return {
    schemaVersion: 1,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    settings: raw.settings,
    customization,
    todo: raw.todo,
    diary,
    music,
    focus,
    habits,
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
