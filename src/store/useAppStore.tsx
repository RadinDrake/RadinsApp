import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { AppData, AppSettings, ModuleId, StorageInfo } from '../types/app';
import type {
  ModuleCustomization,
  ThemePresetId,
  ThemeStyleConfig,
} from '../types/customization';
import type { DiaryEntry } from '../types/diary';
import type { FocusData, FocusSession } from '../types/focus';
import type { Habit, HabitColor, HabitSchedule } from '../types/habits';
import type { MusicData } from '../types/music';
import type { ActiveNav, ListColor, PlanStep, PlanTask, SortOption, TaskList } from '../types/todo';
import {
  createDefaultAppData,
  getStorageInfo,
  loadAppData,
  normalizeAppData,
  saveAppData,
} from '../services/storage';
import { parseDeadline } from '../utils/deadlines';
import { appendDiaryText } from '../utils/diary';
import { playStepCompleteSound, playTaskCompleteSound } from '../utils/sounds';
import {
  ALL_MODULE_IDS,
  createDefaultCustomizationData,
  createDefaultModuleCustomization,
  getEffectiveModuleStyle,
  PRESET_MAP,
  resolveModuleTheme,
  type ResolvedModuleTheme,
} from '../utils/themeEngine';

export type SaveStatus = 'loading' | 'saving' | 'saved' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export interface CreateTaskInput {
  title: string;
  deadline?: string | null;
  important?: boolean;
  myDay?: boolean;
  listId?: string;
  notes?: string;
  steps?: string[];
}

interface AppStoreValue {
  data: AppData;
  isLoaded: boolean;
  saveStatus: SaveStatus;
  lastSavedAt: string | null;
  storageInfo: StorageInfo | null;
  activeModule: ModuleId;
  setActiveModule: (moduleId: ModuleId) => void;
  activeNav: ActiveNav;
  setActiveNav: (nav: ActiveNav) => void;
  selectedTaskId: string | null;
  setSelectedTaskId: (id: string | null) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;
  isSettingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  isCustomizeOpen: boolean;
  setCustomizeOpen: (open: boolean) => void;
  globalResolvedTheme: 'light' | 'dark';
  resolvedTheme: 'light' | 'dark';
  activeModuleTheme: ResolvedModuleTheme;
  toast: ToastItem | null;
  dismissToast: () => void;
  showToast: (message: string, action?: { label: string; onAction: () => void }) => void;

  // Task operations
  addTask: (input: CreateTaskInput) => PlanTask;
  updateTask: (taskId: string, patch: Partial<Omit<PlanTask, 'id' | 'createdAt'>>) => void;
  toggleTaskComplete: (taskId: string) => void;
  toggleTaskImportant: (taskId: string) => void;
  toggleTaskMyDay: (taskId: string) => void;
  deleteTask: (taskId: string) => void;
  addStep: (taskId: string, title: string) => void;
  toggleStep: (taskId: string, stepId: string) => void;
  deleteStep: (taskId: string, stepId: string) => void;
  clearCompletedTasks: () => void;

  // List operations
  addList: (name: string, color: ListColor) => TaskList;
  renameList: (listId: string, name: string, color?: ListColor) => void;
  deleteList: (listId: string) => void;

  // Diary operations
  appendToDiary: (date: string, text: string) => void;
  updateDiaryEntry: (
    date: string,
    patch: Partial<{ content: string; lessonOfTheDay: string }>,
  ) => void;
  deleteDiaryEntry: (date: string) => void;
  setDiaryIncludeTimestamps: (include: boolean) => void;

  // Music persistence operations
  updateMusicData: (patch: Partial<MusicData>) => void;
  toggleLikedTrack: (trackId: string) => void;

  // Focus session operations
  updateFocusSettings: (
    patch: Partial<Omit<FocusData, 'sessions'>>,
  ) => void;
  recordFocusSession: (
    session: Omit<FocusSession, 'id'>,
  ) => FocusSession;
  markFocusSessionTaskCompleted: (sessionId: string) => void;
  deleteFocusSession: (sessionId: string) => void;

  // Habit tracker operations
  addHabit: (input: { name: string; color: HabitColor; schedule: HabitSchedule }) => Habit;
  updateHabit: (
    habitId: string,
    patch: Partial<Pick<Habit, 'name' | 'color' | 'schedule'>>,
  ) => void;
  toggleHabitDate: (habitId: string, date: string) => void;
  deleteHabit: (habitId: string) => void;

  // Settings & backup
  updateSettings: (patch: Partial<AppSettings>) => void;
  replaceAllData: (nextData: AppData) => void;
  applySync: (update: (current: AppData) => AppData) => void;

  // Global & per-module customization
  updateGlobalCustomization: (patch: Partial<ThemeStyleConfig>) => void;
  applyGlobalPreset: (presetId: Exclude<ThemePresetId, 'custom'>) => void;
  updateModuleCustomization: (moduleId: ModuleId, patch: Partial<ModuleCustomization>) => void;
  applyModulePreset: (moduleId: ModuleId, presetId: Exclude<ThemePresetId, 'custom'>) => void;
  setModuleFollowGlobal: (moduleId: ModuleId, followGlobal: boolean) => void;
  resetModuleCustomization: (moduleId: ModuleId) => void;
  copyModuleCustomizationToAll: (sourceModuleId: ModuleId) => void;
  applyGlobalToAllModules: () => void;
  resetAllCustomization: () => void;
  toggleActiveThemeMode: () => void;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getSystemIsDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(() => createDefaultAppData());
  const [isLoaded, setIsLoaded] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('loading');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [storageInfo, setStorageInfo] = useState<StorageInfo | null>(null);

  const [activeModule, setActiveModuleState] = useState<ModuleId>('todo');
  const [activeNav, setActiveNav] = useState<ActiveNav>({ kind: 'smart', view: 'deadlines' });
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const setActiveModule = useCallback((moduleId: ModuleId) => {
    setActiveModuleState(moduleId);
    setSearchQuery('');
  }, []);
  const [sortBy, setSortBy] = useState<SortOption>('deadline');
  const [isSettingsOpen, setSettingsOpen] = useState(false);
  const [isCustomizeOpen, setCustomizeOpen] = useState(false);
  const [systemDark, setSystemDark] = useState<boolean>(getSystemIsDark);
  const [toast, setToast] = useState<ToastItem | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const notifiedTasksRef = useRef<Set<string>>(new Set());
  const saveChainRef = useRef<Promise<void>>(Promise.resolve());
  const lastSentElectronDarkRef = useRef<boolean | null>(null);

  const showToast = useCallback(
    (message: string, action?: { label: string; onAction: () => void }) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({
        id: makeId('toast'),
        message,
        actionLabel: action?.label,
        onAction: action?.onAction,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 4500);
    },
    [],
  );

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  // Load persisted data on mount
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [loaded, info] = await Promise.all([loadAppData(), getStorageInfo()]);
        if (cancelled) return;
        setData(loaded);
        setSortBy(loaded.settings.defaultSort);
        setLastSavedAt(loaded.updatedAt);
        setStorageInfo(info);
        setSaveStatus('saved');
        setIsLoaded(true);
      } catch {
        if (cancelled) return;
        setSaveStatus('error');
        setIsLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // System theme watcher (ignores synthetic prefers-color-scheme echoes caused by Electron's nativeTheme.themeSource)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => {
      if (
        window.radinApi &&
        lastSentElectronDarkRef.current !== null &&
        e.matches === lastSentElectronDarkRef.current
      ) {
        return;
      }
      setSystemDark(e.matches);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const globalResolvedTheme: 'light' | 'dark' =
    data.settings.theme === 'system' ? (systemDark ? 'dark' : 'light') : data.settings.theme;

  const activeModuleTheme = useMemo(
    () => resolveModuleTheme(data.customization, activeModule, globalResolvedTheme),
    [data.customization, activeModule, globalResolvedTheme],
  );

  const resolvedTheme: 'light' | 'dark' = activeModuleTheme.resolvedColorMode;

  // Apply active module's dark class, CSS theme variables, and Electron GTK native theme
  useEffect(() => {
    const isDark = resolvedTheme === 'dark';
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = resolvedTheme;
    for (const [key, val] of Object.entries(activeModuleTheme.cssVars)) {
      root.style.setProperty(key, val);
    }
    if (window.radinApi) {
      lastSentElectronDarkRef.current = isDark;
      void window.radinApi.setTitleBarTheme(isDark);
    }
  }, [resolvedTheme, activeModuleTheme]);

  // Serialize writes in order so rapid edits never overwrite newer data with older snapshots
  const persistNext = useCallback((updater: (prev: AppData) => AppData) => {
    setData((prev) => {
      const next = updater(prev);
      setSaveStatus('saving');
      saveChainRef.current = saveChainRef.current
        .then(async () => {
          const res = await saveAppData(next);
          setLastSavedAt(res.savedAt);
          setSaveStatus('saved');
        })
        .catch(() => {
          setSaveStatus('error');
        });
      return next;
    });
  }, []);

  // Check for deadlines becoming due while app is open (desktop notification)
  useEffect(() => {
    if (!isLoaded || !data.settings.deadlineNotifications || !window.radinApi) return;

    const checkDeadlines = () => {
      const now = Date.now();
      for (const task of data.todo.tasks) {
        if (task.completed || !task.deadline) continue;
        const key = `${task.id}:${task.deadline}`;
        if (notifiedTasksRef.current.has(key)) continue;

        const parsed = parseDeadline(task.deadline);
        if (!parsed || !parsed.hasTime) continue;

        const diffMs = parsed.dateObj.getTime() - now;
        // Notify if due within next 15 minutes (and not more than 1 hour past)
        if (diffMs <= 15 * 60 * 1000 && diffMs >= -60 * 60 * 1000) {
          notifiedTasksRef.current.add(key);
          const body =
            diffMs <= 0
              ? `"${task.title}" deadline has arrived.`
              : `"${task.title}" is due in ${Math.max(1, Math.round(diffMs / 60000))} min.`;
          void window.radinApi?.showNotification("Deadline Reminder — Radin's App", body);
        }
      }
    };

    checkDeadlines();
    const intervalId = window.setInterval(checkDeadlines, 60_000);
    return () => window.clearInterval(intervalId);
  }, [data.todo.tasks, data.settings.deadlineNotifications, isLoaded]);

  const addTask = useCallback(
    (input: CreateTaskInput): PlanTask => {
      const now = new Date().toISOString();
      const defaultListId =
        input.listId ||
        (activeNav.kind === 'list' ? activeNav.listId : data.todo.lists[0]?.id ?? 'list-personal');

      const steps: PlanStep[] = (input.steps ?? [])
        .map((s) => s.trim())
        .filter(Boolean)
        .map((title) => ({
          id: makeId('step'),
          title,
          completed: false,
        }));

      const newTask: PlanTask = {
        id: makeId('task'),
        title: input.title.trim(),
        completed: false,
        completedAt: null,
        important: Boolean(input.important),
        myDay: Boolean(input.myDay),
        deadline: input.deadline ?? null,
        notes: (input.notes ?? '').trim(),
        steps,
        listId: defaultListId,
        createdAt: now,
        updatedAt: now,
      };

      persistNext((prev) => ({
        ...prev,
        todo: {
          ...prev.todo,
          tasks: [newTask, ...prev.todo.tasks],
        },
      }));

      return newTask;
    },
    [activeNav, data.todo.lists, persistNext],
  );

  const updateTask = useCallback(
    (taskId: string, patch: Partial<Omit<PlanTask, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      persistNext((prev) => ({
        ...prev,
        todo: {
          ...prev.todo,
          tasks: prev.todo.tasks.map((t) =>
            t.id === taskId ? { ...t, ...patch, updatedAt: now } : t,
          ),
        },
      }));
    },
    [persistNext],
  );

  const toggleTaskComplete = useCallback(
    (taskId: string) => {
      const target = data.todo.tasks.find((t) => t.id === taskId);
      if (target && !target.completed) {
        playTaskCompleteSound();
      }
      const now = new Date().toISOString();
      persistNext((prev) => ({
        ...prev,
        todo: {
          ...prev.todo,
          tasks: prev.todo.tasks.map((t) => {
            if (t.id !== taskId) return t;
            const completed = !t.completed;
            return {
              ...t,
              completed,
              completedAt: completed ? now : null,
              updatedAt: now,
            };
          }),
        },
      }));
    },
    [data.todo.tasks, persistNext],
  );

  const toggleTaskImportant = useCallback(
    (taskId: string) => {
      const now = new Date().toISOString();
      persistNext((prev) => ({
        ...prev,
        todo: {
          ...prev.todo,
          tasks: prev.todo.tasks.map((t) =>
            t.id === taskId ? { ...t, important: !t.important, updatedAt: now } : t,
          ),
        },
      }));
    },
    [persistNext],
  );

  const toggleTaskMyDay = useCallback(
    (taskId: string) => {
      const now = new Date().toISOString();
      persistNext((prev) => ({
        ...prev,
        todo: {
          ...prev.todo,
          tasks: prev.todo.tasks.map((t) =>
            t.id === taskId ? { ...t, myDay: !t.myDay, updatedAt: now } : t,
          ),
        },
      }));
    },
    [persistNext],
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      const deleted = data.todo.tasks.find((t) => t.id === taskId);
      if (!deleted) return;

      if (selectedTaskId === taskId) {
        setSelectedTaskId(null);
      }

      persistNext((prev) => ({
        ...prev,
        todo: {
          ...prev.todo,
          tasks: prev.todo.tasks.filter((t) => t.id !== taskId),
        },
      }));

      showToast(`Deleted "${deleted.title}"`, {
        label: 'Undo',
        onAction: () => {
          persistNext((prev) => ({
            ...prev,
            todo: {
              ...prev.todo,
              tasks: [deleted, ...prev.todo.tasks],
            },
          }));
          dismissToast();
        },
      });
    },
    [data.todo.tasks, dismissToast, persistNext, selectedTaskId, showToast],
  );

  const addStep = useCallback(
    (taskId: string, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      const step: PlanStep = { id: makeId('step'), title: trimmed, completed: false };
      persistNext((prev) => ({
        ...prev,
        todo: {
          ...prev.todo,
          tasks: prev.todo.tasks.map((t) =>
            t.id === taskId ? { ...t, steps: [...t.steps, step], updatedAt: now } : t,
          ),
        },
      }));
    },
    [persistNext],
  );

  const toggleStep = useCallback(
    (taskId: string, stepId: string) => {
      const targetTask = data.todo.tasks.find((t) => t.id === taskId);
      const targetStep = targetTask?.steps.find((s) => s.id === stepId);
      if (targetStep && !targetStep.completed) {
        playStepCompleteSound();
      }
      const now = new Date().toISOString();
      persistNext((prev) => ({
        ...prev,
        todo: {
          ...prev.todo,
          tasks: prev.todo.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  steps: t.steps.map((s) =>
                    s.id === stepId ? { ...s, completed: !s.completed } : s,
                  ),
                  updatedAt: now,
                }
              : t,
          ),
        },
      }));
    },
    [data.todo.tasks, persistNext],
  );

  const deleteStep = useCallback(
    (taskId: string, stepId: string) => {
      const now = new Date().toISOString();
      persistNext((prev) => ({
        ...prev,
        todo: {
          ...prev.todo,
          tasks: prev.todo.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  steps: t.steps.filter((s) => s.id !== stepId),
                  updatedAt: now,
                }
              : t,
          ),
        },
      }));
    },
    [persistNext],
  );

  const clearCompletedTasks = useCallback(() => {
    const completedSnapshot = data.todo.tasks.filter((t) => t.completed);
    if (completedSnapshot.length === 0) return;

    persistNext((prev) => ({
      ...prev,
      todo: {
        ...prev.todo,
        tasks: prev.todo.tasks.filter((t) => !t.completed),
      },
    }));

    showToast(`Cleared ${completedSnapshot.length} completed plan${completedSnapshot.length === 1 ? '' : 's'}`, {
      label: 'Undo',
      onAction: () => {
        persistNext((prev) => ({
          ...prev,
          todo: {
            ...prev.todo,
            tasks: [...prev.todo.tasks, ...completedSnapshot],
          },
        }));
        dismissToast();
      },
    });
  }, [data.todo.tasks, dismissToast, persistNext, showToast]);

  const addList = useCallback(
    (name: string, color: ListColor): TaskList => {
      const newList: TaskList = {
        id: makeId('list'),
        name: name.trim(),
        color,
        createdAt: new Date().toISOString(),
      };
      persistNext((prev) => ({
        ...prev,
        todo: {
          ...prev.todo,
          lists: [...prev.todo.lists, newList],
        },
      }));
      return newList;
    },
    [persistNext],
  );

  const renameList = useCallback(
    (listId: string, name: string, color?: ListColor) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      persistNext((prev) => ({
        ...prev,
        todo: {
          ...prev.todo,
          lists: prev.todo.lists.map((l) =>
            l.id === listId ? { ...l, name: trimmed, ...(color ? { color } : {}) } : l,
          ),
        },
      }));
    },
    [persistNext],
  );

  const deleteList = useCallback(
    (listId: string) => {
      if (data.todo.lists.length <= 1) return;
      const fallbackListId = data.todo.lists.find((l) => l.id !== listId)!.id;

      if (activeNav.kind === 'list' && activeNav.listId === listId) {
        setActiveNav({ kind: 'smart', view: 'deadlines' });
      }

      persistNext((prev) => ({
        ...prev,
        todo: {
          lists: prev.todo.lists.filter((l) => l.id !== listId),
          tasks: prev.todo.tasks.map((t) =>
            t.listId === listId ? { ...t, listId: fallbackListId } : t,
          ),
        },
      }));
      showToast('List deleted — plans moved to remaining list');
    },
    [activeNav, data.todo.lists, persistNext, showToast],
  );

  const appendToDiary = useCallback(
    (date: string, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const nowIso = new Date().toISOString();
      const nowDate = new Date();

      persistNext((prev) => {
        const existing = prev.diary.entries.find((e) => e.date === date);
        const includeTimestamp = prev.diary.includeTimestamps;

        if (existing) {
          const updated: DiaryEntry = {
            ...existing,
            content: appendDiaryText(existing.content, clean, {
              includeTimestamp,
              now: nowDate,
            }),
            additionsCount: existing.additionsCount + 1,
            updatedAt: nowIso,
          };
          return {
            ...prev,
            diary: {
              ...prev.diary,
              entries: prev.diary.entries.map((e) => (e.date === date ? updated : e)),
            },
          };
        }

        const created: DiaryEntry = {
          id: makeId('diary'),
          date,
          content: appendDiaryText('', clean, { includeTimestamp, now: nowDate }),
          lessonOfTheDay: '',
          additionsCount: 1,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        return {
          ...prev,
          diary: {
            ...prev.diary,
            entries: [created, ...prev.diary.entries],
          },
        };
      });
    },
    [persistNext],
  );

  const updateDiaryEntry = useCallback(
    (date: string, patch: Partial<{ content: string; lessonOfTheDay: string }>) => {
      const nowIso = new Date().toISOString();
      persistNext((prev) => {
        const existing = prev.diary.entries.find((e) => e.date === date);
        if (existing) {
          const updated: DiaryEntry = {
            ...existing,
            ...patch,
            updatedAt: nowIso,
          };
          return {
            ...prev,
            diary: {
              ...prev.diary,
              entries: prev.diary.entries.map((e) => (e.date === date ? updated : e)),
            },
          };
        }

        const created: DiaryEntry = {
          id: makeId('diary'),
          date,
          content: patch.content ?? '',
          lessonOfTheDay: patch.lessonOfTheDay ?? '',
          additionsCount: patch.content?.trim() ? 1 : 0,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        return {
          ...prev,
          diary: {
            ...prev.diary,
            entries: [created, ...prev.diary.entries],
          },
        };
      });
    },
    [persistNext],
  );

  const deleteDiaryEntry = useCallback(
    (date: string) => {
      const deleted = data.diary.entries.find((e) => e.date === date);
      if (!deleted) return;

      persistNext((prev) => ({
        ...prev,
        diary: {
          ...prev.diary,
          entries: prev.diary.entries.filter((e) => e.date !== date),
        },
      }));

      showToast(`Deleted diary entry for ${date}`, {
        label: 'Undo',
        onAction: () => {
          persistNext((prev) => ({
            ...prev,
            diary: {
              ...prev.diary,
              entries: [deleted, ...prev.diary.entries.filter((e) => e.date !== date)],
            },
          }));
          dismissToast();
        },
      });
    },
    [data.diary.entries, dismissToast, persistNext, showToast],
  );

  const setDiaryIncludeTimestamps = useCallback(
    (include: boolean) => {
      persistNext((prev) => ({
        ...prev,
        diary: {
          ...prev.diary,
          includeTimestamps: include,
        },
      }));
    },
    [persistNext],
  );

  const updateMusicData = useCallback(
    (patch: Partial<MusicData>) => {
      persistNext((prev) => ({
        ...prev,
        music: {
          ...prev.music,
          ...patch,
        },
      }));
    },
    [persistNext],
  );

  const toggleLikedTrack = useCallback(
    (trackId: string) => {
      persistNext((prev) => {
        const exists = prev.music.likedTrackIds.includes(trackId);
        const likedTrackIds = exists
          ? prev.music.likedTrackIds.filter((id) => id !== trackId)
          : [...prev.music.likedTrackIds, trackId];
        return {
          ...prev,
          music: {
            ...prev.music,
            likedTrackIds,
          },
        };
      });
    },
    [persistNext],
  );

  const updateFocusSettings = useCallback(
    (patch: Partial<Omit<FocusData, 'sessions'>>) => {
      persistNext((prev) => ({
        ...prev,
        focus: {
          ...prev.focus,
          ...patch,
        },
      }));
    },
    [persistNext],
  );

  const recordFocusSession = useCallback(
    (input: Omit<FocusSession, 'id'>): FocusSession => {
      const created: FocusSession = {
        ...input,
        id: makeId('focus'),
      };
      persistNext((prev) => ({
        ...prev,
        focus: {
          ...prev.focus,
          sessions: [created, ...prev.focus.sessions],
        },
      }));
      return created;
    },
    [persistNext],
  );

  const markFocusSessionTaskCompleted = useCallback(
    (sessionId: string) => {
      persistNext((prev) => ({
        ...prev,
        focus: {
          ...prev.focus,
          sessions: prev.focus.sessions.map((s) =>
            s.id === sessionId ? { ...s, taskCompleted: true } : s,
          ),
        },
      }));
    },
    [persistNext],
  );

  const deleteFocusSession = useCallback(
    (sessionId: string) => {
      const deleted = data.focus.sessions.find((s) => s.id === sessionId);
      if (!deleted) return;
      persistNext((prev) => ({
        ...prev,
        focus: {
          ...prev.focus,
          sessions: prev.focus.sessions.filter((s) => s.id !== sessionId),
        },
      }));
      showToast('Focus session removed', {
        label: 'Undo',
        onAction: () => {
          persistNext((prev) => ({
            ...prev,
            focus: {
              ...prev.focus,
              sessions: [deleted, ...prev.focus.sessions],
            },
          }));
          dismissToast();
        },
      });
    },
    [data.focus.sessions, dismissToast, persistNext, showToast],
  );

  const addHabit = useCallback(
    (input: { name: string; color: HabitColor; schedule: HabitSchedule }): Habit => {
      const created: Habit = {
        id: makeId('habit'),
        name: input.name.trim(),
        color: input.color,
        schedule: input.schedule,
        completedDates: [],
        createdAt: new Date().toISOString(),
      };
      persistNext((prev) => ({
        ...prev,
        habits: {
          habits: [created, ...prev.habits.habits],
        },
      }));
      return created;
    },
    [persistNext],
  );

  const updateHabit = useCallback(
    (
      habitId: string,
      patch: Partial<Pick<Habit, 'name' | 'color' | 'schedule'>>,
    ) => {
      persistNext((prev) => ({
        ...prev,
        habits: {
          habits: prev.habits.habits.map((h) =>
            h.id === habitId
              ? {
                  ...h,
                  ...patch,
                  name: patch.name !== undefined ? patch.name.trim() : h.name,
                }
              : h,
          ),
        },
      }));
    },
    [persistNext],
  );

  const toggleHabitDate = useCallback(
    (habitId: string, date: string) => {
      const target = data.habits.habits.find((h) => h.id === habitId);
      const alreadyDone = target?.completedDates.includes(date) ?? false;
      if (target && !alreadyDone) {
        playTaskCompleteSound();
      }
      persistNext((prev) => ({
        ...prev,
        habits: {
          habits: prev.habits.habits.map((h) => {
            if (h.id !== habitId) return h;
            const exists = h.completedDates.includes(date);
            const completedDates = exists
              ? h.completedDates.filter((d) => d !== date)
              : [...h.completedDates, date].sort();
            return { ...h, completedDates };
          }),
        },
      }));
    },
    [data.habits.habits, persistNext],
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      const deleted = data.habits.habits.find((h) => h.id === habitId);
      if (!deleted) return;
      persistNext((prev) => ({
        ...prev,
        habits: {
          habits: prev.habits.habits.filter((h) => h.id !== habitId),
        },
      }));
      showToast(`Deleted habit "${deleted.name}"`, {
        label: 'Undo',
        onAction: () => {
          persistNext((prev) => ({
            ...prev,
            habits: {
              habits: [deleted, ...prev.habits.habits],
            },
          }));
          dismissToast();
        },
      });
    },
    [data.habits.habits, dismissToast, persistNext, showToast],
  );

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      if (patch.defaultSort) {
        setSortBy(patch.defaultSort);
      }
      persistNext((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ...patch,
        },
      }));
    },
    [persistNext],
  );

  const replaceAllData = useCallback(
    (nextData: AppData) => {
      const normalized = normalizeAppData(nextData);
      setSelectedTaskId(null);
      setSortBy(normalized.settings.defaultSort);
      persistNext(() => normalized);
      showToast('Backup restored and saved');
    },
    [persistNext, showToast],
  );

  const applySync = useCallback(
    (update: (current: AppData) => AppData) => {
      setData((prev) => {
        if (update(prev) !== prev) queueMicrotask(() => persistNext(update));
        return prev;
      });
    },
    [persistNext],
  );

  const updateGlobalCustomization = useCallback(
    (patch: Partial<ThemeStyleConfig>) => {
      persistNext((prev) => ({
        ...prev,
        customization: {
          ...prev.customization,
          global: {
            ...prev.customization.global,
            ...patch,
            presetId: patch.presetId ?? 'custom',
          },
        },
      }));
    },
    [persistNext],
  );

  const applyGlobalPreset = useCallback(
    (presetId: Exclude<ThemePresetId, 'custom'>) => {
      const preset = PRESET_MAP[presetId];
      if (!preset) return;
      persistNext((prev) => ({
        ...prev,
        customization: {
          ...prev.customization,
          global: { ...preset.config },
        },
      }));
    },
    [persistNext],
  );

  const updateModuleCustomization = useCallback(
    (moduleId: ModuleId, patch: Partial<ModuleCustomization>) => {
      persistNext((prev) => {
        const current = prev.customization.modules[moduleId];
        const isStylePatch =
          patch.accentColor !== undefined ||
          patch.secondaryColor !== undefined ||
          patch.backgroundStyle !== undefined ||
          patch.customBgTint !== undefined ||
          patch.cardStyle !== undefined ||
          patch.cornerStyle !== undefined ||
          patch.fontStyle !== undefined;

        // If module was following global and the user edits a style property, fork from global cleanly
        const base =
          current.followGlobal && isStylePatch
            ? { ...current, ...prev.customization.global }
            : current;

        const nextMod: ModuleCustomization = {
          ...base,
          ...patch,
          followGlobal:
            patch.followGlobal !== undefined
              ? patch.followGlobal
              : isStylePatch
                ? false
                : current.followGlobal,
          presetId:
            patch.presetId !== undefined
              ? patch.presetId
              : isStylePatch
                ? 'custom'
                : base.presetId,
        };

        return {
          ...prev,
          customization: {
            ...prev.customization,
            modules: {
              ...prev.customization.modules,
              [moduleId]: nextMod,
            },
          },
        };
      });
    },
    [persistNext],
  );

  const applyModulePreset = useCallback(
    (moduleId: ModuleId, presetId: Exclude<ThemePresetId, 'custom'>) => {
      const preset = PRESET_MAP[presetId];
      if (!preset) return;
      persistNext((prev) => {
        const current = prev.customization.modules[moduleId];
        return {
          ...prev,
          customization: {
            ...prev.customization,
            modules: {
              ...prev.customization.modules,
              [moduleId]: {
                ...current,
                ...preset.config,
                followGlobal: false,
                colorMode: preset.preferredColorMode ?? current.colorMode,
              },
            },
          },
        };
      });
    },
    [persistNext],
  );

  const setModuleFollowGlobal = useCallback(
    (moduleId: ModuleId, followGlobal: boolean) => {
      persistNext((prev) => {
        const current = prev.customization.modules[moduleId];
        return {
          ...prev,
          customization: {
            ...prev.customization,
            modules: {
              ...prev.customization.modules,
              [moduleId]: {
                ...current,
                followGlobal,
                ...(followGlobal ? { colorMode: 'global' as const } : {}),
              },
            },
          },
        };
      });
    },
    [persistNext],
  );

  const resetModuleCustomization = useCallback(
    (moduleId: ModuleId) => {
      persistNext((prev) => ({
        ...prev,
        customization: {
          ...prev.customization,
          modules: {
            ...prev.customization.modules,
            [moduleId]: createDefaultModuleCustomization(moduleId),
          },
        },
      }));
      showToast('Feature theme reset to default');
    },
    [persistNext, showToast],
  );

  const copyModuleCustomizationToAll = useCallback(
    (sourceModuleId: ModuleId) => {
      persistNext((prev) => {
        const { config, colorMode } = getEffectiveModuleStyle(prev.customization, sourceModuleId);
        const nextModules = { ...prev.customization.modules };
        for (const modId of ALL_MODULE_IDS) {
          nextModules[modId] = {
            ...config,
            followGlobal: false,
            colorMode,
          };
        }
        return {
          ...prev,
          customization: {
            ...prev.customization,
            modules: nextModules,
          },
        };
      });
      showToast('Copied style to all features');
    },
    [persistNext, showToast],
  );

  const applyGlobalToAllModules = useCallback(() => {
    persistNext((prev) => {
      const nextModules = { ...prev.customization.modules };
      for (const modId of ALL_MODULE_IDS) {
        nextModules[modId] = {
          ...prev.customization.global,
          followGlobal: true,
          colorMode: 'global',
        };
      }
      return {
        ...prev,
        customization: {
          ...prev.customization,
          modules: nextModules,
        },
      };
    });
    showToast('All features now follow the Global theme');
  }, [persistNext, showToast]);

  const resetAllCustomization = useCallback(() => {
    persistNext((prev) => ({
      ...prev,
      customization: createDefaultCustomizationData(),
    }));
    showToast('Restored default global and per-feature themes');
  }, [persistNext, showToast]);

  const toggleActiveThemeMode = useCallback(() => {
    const mod = data.customization.modules[activeModule];
    const nextMode: 'light' | 'dark' = resolvedTheme === 'dark' ? 'light' : 'dark';
    if (mod && mod.colorMode !== 'global') {
      updateModuleCustomization(activeModule, { colorMode: nextMode });
    } else {
      updateSettings({ theme: nextMode });
    }
  }, [activeModule, data.customization.modules, resolvedTheme, updateModuleCustomization, updateSettings]);

  const value = useMemo<AppStoreValue>(
    () => ({
      data,
      isLoaded,
      saveStatus,
      lastSavedAt,
      storageInfo,
      activeModule,
      setActiveModule,
      activeNav,
      setActiveNav,
      selectedTaskId,
      setSelectedTaskId,
      searchQuery,
      setSearchQuery,
      sortBy,
      setSortBy,
      isSettingsOpen,
      setSettingsOpen,
      isCustomizeOpen,
      setCustomizeOpen,
      globalResolvedTheme,
      resolvedTheme,
      activeModuleTheme,
      toast,
      dismissToast,
      showToast,
      addTask,
      updateTask,
      toggleTaskComplete,
      toggleTaskImportant,
      toggleTaskMyDay,
      deleteTask,
      addStep,
      toggleStep,
      deleteStep,
      clearCompletedTasks,
      addList,
      renameList,
      deleteList,
      appendToDiary,
      updateDiaryEntry,
      deleteDiaryEntry,
      setDiaryIncludeTimestamps,
      updateMusicData,
      toggleLikedTrack,
      updateFocusSettings,
      recordFocusSession,
      markFocusSessionTaskCompleted,
      deleteFocusSession,
      addHabit,
      updateHabit,
      toggleHabitDate,
      deleteHabit,
      updateSettings,
      replaceAllData,
      applySync,
      updateGlobalCustomization,
      applyGlobalPreset,
      updateModuleCustomization,
      applyModulePreset,
      setModuleFollowGlobal,
      resetModuleCustomization,
      copyModuleCustomizationToAll,
      applyGlobalToAllModules,
      resetAllCustomization,
      toggleActiveThemeMode,
    }),
    [
      data,
      isLoaded,
      saveStatus,
      lastSavedAt,
      storageInfo,
      activeModule,
      setActiveModule,
      activeNav,
      selectedTaskId,
      searchQuery,
      sortBy,
      isSettingsOpen,
      isCustomizeOpen,
      globalResolvedTheme,
      resolvedTheme,
      activeModuleTheme,
      toast,
      dismissToast,
      showToast,
      addTask,
      updateTask,
      toggleTaskComplete,
      toggleTaskImportant,
      toggleTaskMyDay,
      deleteTask,
      addStep,
      toggleStep,
      deleteStep,
      clearCompletedTasks,
      addList,
      renameList,
      deleteList,
      appendToDiary,
      updateDiaryEntry,
      deleteDiaryEntry,
      setDiaryIncludeTimestamps,
      updateMusicData,
      toggleLikedTrack,
      updateFocusSettings,
      recordFocusSession,
      markFocusSessionTaskCompleted,
      deleteFocusSession,
      addHabit,
      updateHabit,
      toggleHabitDate,
      deleteHabit,
      updateSettings,
      replaceAllData,
      applySync,
      updateGlobalCustomization,
      applyGlobalPreset,
      updateModuleCustomization,
      applyModulePreset,
      setModuleFollowGlobal,
      resetModuleCustomization,
      copyModuleCustomizationToAll,
      applyGlobalToAllModules,
      resetAllCustomization,
      toggleActiveThemeMode,
    ],
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppStoreProvider');
  }
  return ctx;
}
