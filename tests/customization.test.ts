import { describe, expect, it } from 'vitest';
import { createDefaultAppData, normalizeAppData } from '../src/services/storage';
import {
  ALL_MODULE_IDS,
  createDefaultCustomizationData,
  ensureAccessibleAccentText,
  getContrastRatio,
  getReadableTextOnColor,
  normalizeCustomizationData,
  PRESET_MAP,
  resolveModuleTheme,
  THEME_PRESETS,
} from '../src/utils/themeEngine';

describe('Customization engine & storage migration', () => {
  it('migrates legacy AppData without customization field while preserving all existing data', () => {
    const base = createDefaultAppData();
    const legacyPayload = {
      schemaVersion: 1 as const,
      updatedAt: '2026-12-20T00:00:00.000Z',
      settings: base.settings,
      todo: {
        lists: base.todo.lists,
        tasks: [
          {
            id: 'legacy-task-1',
            title: 'Keep my existing plan',
            completed: false,
            completedAt: null,
            important: true,
            myDay: false,
            deadline: '2026-12-30',
            notes: '',
            steps: [],
            listId: 'list-personal',
            createdAt: '2026-12-20T00:00:00.000Z',
            updatedAt: '2026-12-20T00:00:00.000Z',
          },
        ],
      },
      diary: {
        entries: [
          {
            id: 'd1',
            date: '2026-12-20',
            content: 'Legacy diary thought',
            lessonOfTheDay: 'Always back up',
            additionsCount: 1,
            createdAt: '2026-12-20T00:00:00.000Z',
            updatedAt: '2026-12-20T00:00:00.000Z',
          },
        ],
        includeTimestamps: true,
      },
    };

    const normalized = normalizeAppData(legacyPayload);

    expect(normalized.todo.tasks).toHaveLength(1);
    expect(normalized.todo.tasks[0].title).toBe('Keep my existing plan');
    expect(normalized.diary.entries[0].content).toBe('Legacy diary thought');
    expect(normalized.customization).toBeDefined();
    expect(normalized.customization.global.presetId).toBe('ubuntu-yaru');
    for (const modId of ALL_MODULE_IDS) {
      expect(normalized.customization.modules[modId]).toBeDefined();
      expect(normalized.customization.modules[modId].accentColor).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('sanitizes malformed hex colors and invalid enum values during normalization', () => {
    const normalized = normalizeCustomizationData({
      global: {
        presetId: 'not-a-preset',
        accentColor: 'javascript:alert(1)',
        secondaryColor: '#zzz',
        backgroundStyle: 'lava',
        customBgTint: 'bad-hex',
        cardStyle: 'neon-3d',
        cornerStyle: 'hexagon',
        fontStyle: 'comic-sans',
      },
      modules: {
        todo: {
          accentColor: '#1234AB',
          backgroundStyle: 'dots',
          colorMode: 'invalid-mode',
          followGlobal: 'yes',
        },
      },
    });

    expect(normalized.global.presetId).toBe('ubuntu-yaru');
    expect(normalized.global.accentColor).toBe('#e95420');
    expect(normalized.global.backgroundStyle).toBe('gradient');
    expect(normalized.global.cardStyle).toBe('clean');
    expect(normalized.global.cornerStyle).toBe('rounded');
    expect(normalized.global.fontStyle).toBe('sans');

    // Valid module override kept & lowercased; invalid fields fell back safely
    expect(normalized.modules.todo.accentColor).toBe('#1234ab');
    expect(normalized.modules.todo.backgroundStyle).toBe('dots');
    expect(normalized.modules.todo.colorMode).toBe('global');
    expect(normalized.modules.todo.followGlobal).toBe(false);
  });

  it('keeps per-module theme resolution strictly isolated between features', () => {
    const customization = createDefaultCustomizationData();
    customization.modules.todo = {
      ...PRESET_MAP['midnight-neon'].config,
      followGlobal: false,
      colorMode: 'dark',
    };
    customization.modules.diary = {
      ...PRESET_MAP['rose-paper'].config,
      followGlobal: false,
      colorMode: 'light',
    };

    const todoResolved = resolveModuleTheme(customization, 'todo', 'light');
    const diaryResolved = resolveModuleTheme(customization, 'diary', 'dark');
    const habitsResolved = resolveModuleTheme(customization, 'habits', 'light');

    expect(todoResolved.resolvedColorMode).toBe('dark');
    expect(todoResolved.cssVars['--win-accent']).toBe('#8b5cf6');
    expect(todoResolved.cssVars['--win-radius-card']).toBe('22px');

    expect(diaryResolved.resolvedColorMode).toBe('light');
    expect(diaryResolved.cssVars['--win-accent']).toBe('#e11d48');
    expect(diaryResolved.cssVars['--win-font-family']).toContain('serif');

    // Habits remains untouched with its own signature Forest Calm theme
    expect(habitsResolved.resolvedColorMode).toBe('light');
    expect(habitsResolved.cssVars['--win-accent']).toBe('#10b981');
  });

  it('inherits global theme tokens when a module sets followGlobal to true', () => {
    const customization = createDefaultCustomizationData();
    customization.global = { ...PRESET_MAP['sunset-warmth'].config };
    customization.modules.focus.followGlobal = true;
    customization.modules.focus.colorMode = 'global';

    const focusResolved = resolveModuleTheme(customization, 'focus', 'dark');
    expect(focusResolved.isFollowingGlobal).toBe(true);
    expect(focusResolved.resolvedColorMode).toBe('dark');
    expect(focusResolved.effectiveConfig.accentColor).toBe('#f97316');
    expect(focusResolved.cssVars['--win-accent']).toBe('#f97316');
  });

  it('guarantees readable contrast for every preset and extreme custom colors in both Light and Dark modes', () => {
    expect(getReadableTextOnColor('#facc15')).toBe('#111827');
    expect(getReadableTextOnColor('#22d3ee')).toBe('#111827');
    expect(getReadableTextOnColor('#4f46e5')).toBe('#ffffff');
    expect(getReadableTextOnColor('#1e1b4b')).toBe('#ffffff');

    // Extreme bright yellow on white light card must adjust to >= 4.5:1
    const lightAccessible = ensureAccessibleAccentText('#fde047', '#ffffff', false);
    expect(getContrastRatio(lightAccessible, '#ffffff')).toBeGreaterThanOrEqual(4.5);

    // Extreme deep navy on dark card must adjust to >= 4.5:1
    const darkAccessible = ensureAccessibleAccentText('#172554', '#252730', true);
    expect(getContrastRatio(darkAccessible, '#252730')).toBeGreaterThanOrEqual(4.5);

    // Every built-in preset resolves cleanly in both light and dark modes
    for (const preset of THEME_PRESETS) {
      const customization = createDefaultCustomizationData();
      customization.modules.todo = {
        ...preset.config,
        followGlobal: false,
        colorMode: 'light',
      };
      const light = resolveModuleTheme(customization, 'todo', 'light');
      expect(light.cssVars['--win-accent']).toBe(preset.config.accentColor);
      expect(light.cssVars['--win-accent-contrast']).toMatch(/^#(ffffff|111827)$/);

      customization.modules.todo.colorMode = 'dark';
      const dark = resolveModuleTheme(customization, 'todo', 'dark');
      expect(dark.cssVars['--win-accent']).toBe(preset.config.accentColor);
      expect(dark.cssVars['--win-accent-contrast']).toMatch(/^#(ffffff|111827)$/);
    }
  });
});
