import { describe, expect, it } from 'vitest';
import { createDefaultAppData, normalizeAppData } from '../src/services/storage';
import type { FocusSession } from '../src/types/focus';
import {
  computeFocusStats,
  formatFocusDuration,
  formatTimerDisplay,
  getPresetDurations,
} from '../src/utils/focus';

function makeSession(overrides: Partial<FocusSession>): FocusSession {
  return {
    id: overrides.id ?? 'f1',
    taskId: overrides.taskId ?? null,
    taskTitle: overrides.taskTitle ?? 'Study',
    preset: overrides.preset ?? '25-5',
    plannedMinutes: overrides.plannedMinutes ?? 25,
    durationSeconds: overrides.durationSeconds ?? 1500,
    completedEarly: overrides.completedEarly ?? false,
    taskCompleted: overrides.taskCompleted ?? false,
    date: overrides.date ?? '2026-12-26',
    startedAt: '2026-12-26T10:00:00.000Z',
    endedAt: '2026-12-26T10:25:00.000Z',
  };
}

describe('focus utilities', () => {
  it('returns preset durations and clamps custom focus/break minutes', () => {
    expect(getPresetDurations('25-5', 40, 8)).toEqual({ focusMinutes: 25, breakMinutes: 5 });
    expect(getPresetDurations('50-10', 40, 8)).toEqual({ focusMinutes: 50, breakMinutes: 10 });
    expect(getPresetDurations('custom', 45, 12)).toEqual({ focusMinutes: 45, breakMinutes: 12 });
    expect(getPresetDurations('custom', 999, -5)).toEqual({ focusMinutes: 180, breakMinutes: 1 });
  });

  it('formats timer countdowns and focus durations cleanly', () => {
    expect(formatTimerDisplay(1500)).toBe('25:00');
    expect(formatTimerDisplay(65)).toBe('01:05');
    expect(formatTimerDisplay(0)).toBe('00:00');

    expect(formatFocusDuration(45)).toBe('45s');
    expect(formatFocusDuration(1500)).toBe('25m');
    expect(formatFocusDuration(5100)).toBe('1h 25m');
    expect(formatFocusDuration(3600)).toBe('1h');
  });

  it('computes today, weekly, and all-time study/work statistics', () => {
    const now = new Date(2026, 11, 26, 15, 0);
    const sessions = [
      makeSession({ id: '1', date: '2026-12-26', durationSeconds: 1500 }),
      makeSession({ id: '2', date: '2026-12-26', durationSeconds: 3000 }),
      makeSession({ id: '3', date: '2026-12-22', durationSeconds: 1500 }),
      makeSession({ id: '4', date: '2026-12-10', durationSeconds: 3600 }),
    ];

    const stats = computeFocusStats(sessions, now);
    expect(stats.todaySeconds).toBe(4500);
    expect(stats.todaySessions).toBe(2);
    expect(stats.weekSeconds).toBe(6000);
    expect(stats.totalSeconds).toBe(9600);
    expect(stats.totalSessions).toBe(4);
  });

  it('migrates saved data without focus slice cleanly', () => {
    const defaults = createDefaultAppData();
    const { focus: _omitted, ...legacy } = defaults;
    const normalized = normalizeAppData(legacy);
    expect(normalized.focus.preset).toBe('25-5');
    expect(normalized.focus.sessions).toEqual([]);
  });
});
