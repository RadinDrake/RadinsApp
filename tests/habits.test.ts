import { describe, expect, it } from 'vitest';
import { createDefaultAppData, normalizeAppData } from '../src/services/storage';
import type { Habit } from '../src/types/habits';
import {
  buildHeatmapGrid,
  computeHabitsOverview,
  formatScheduleLabel,
  getHabitCompletionRate,
  getHabitStreaks,
  isHabitScheduledOnDate,
} from '../src/utils/habits';

function makeHabit(overrides: Partial<Habit>): Habit {
  return {
    id: overrides.id ?? 'h1',
    name: overrides.name ?? 'Read 10 pages',
    color: overrides.color ?? 'orange',
    schedule: overrides.schedule ?? { type: 'daily' },
    completedDates: overrides.completedDates ?? [],
    createdAt: overrides.createdAt ?? '2026-12-01T08:00:00.000Z',
  };
}

describe('habit tracker utilities', () => {
  it('handles daily, weekdays, custom days, and weekly schedules accurately', () => {
    const daily = makeHabit({ schedule: { type: 'daily' } });
    const weekdays = makeHabit({ schedule: { type: 'weekdays' } });
    const mwf = makeHabit({ schedule: { type: 'custom-days', daysOfWeek: [1, 3, 5] } });
    const weekly = makeHabit({ schedule: { type: 'weekly-target', timesPerWeek: 3 } });

    // 2026-12-26 is Saturday, 2026-12-27 is Sunday, 2026-12-28 is Monday
    expect(isHabitScheduledOnDate(daily, '2026-12-26')).toBe(true);
    expect(isHabitScheduledOnDate(weekdays, '2026-12-26')).toBe(false);
    expect(isHabitScheduledOnDate(weekdays, '2026-12-28')).toBe(true);
    expect(isHabitScheduledOnDate(mwf, '2026-12-28')).toBe(true); // Mon
    expect(isHabitScheduledOnDate(mwf, '2026-12-29')).toBe(false); // Tue

    expect(formatScheduleLabel(daily.schedule)).toBe('Every day');
    expect(formatScheduleLabel(weekdays.schedule)).toBe('Weekdays');
    expect(formatScheduleLabel(mwf.schedule)).toBe('Mon, Wed, Fri');
    expect(formatScheduleLabel(weekly.schedule)).toBe('3× / week');
  });

  it('computes day streaks across weekdays without penalizing weekends', () => {
    // 2026-12-24 Thu, 2026-12-25 Fri, 2026-12-26 Sat (rest), 2026-12-27 Sun (rest), 2026-12-28 Mon
    const weekdaysHabit = makeHabit({
      schedule: { type: 'weekdays' },
      completedDates: ['2026-12-24', '2026-12-25', '2026-12-28'],
    });

    const streaks = getHabitStreaks(weekdaysHabit, '2026-12-28');
    expect(streaks.current).toBe(3);
    expect(streaks.best).toBe(3);
    expect(streaks.unit).toBe('day');
  });

  it('computes weekly streaks and weekly progress for N-times-per-week habits', () => {
    // Week 1 (Mon 2026-12-14..20): 3 check-ins -> meets target
    // Week 2 (Mon 2026-12-21..27): 3 check-ins -> meets target
    const gym = makeHabit({
      name: 'Go to the gym',
      schedule: { type: 'weekly-target', timesPerWeek: 3 },
      completedDates: [
        '2026-12-14',
        '2026-12-16',
        '2026-12-18',
        '2026-12-21',
        '2026-12-23',
        '2026-12-26',
      ],
    });

    const streaks = getHabitStreaks(gym, '2026-12-27');
    expect(streaks.current).toBe(2);
    expect(streaks.best).toBe(2);
    expect(streaks.unit).toBe('week');
    expect(streaks.thisWeekCount).toBe(3);
    expect(streaks.thisWeekTarget).toBe(3);
  });

  it('builds 16-week calendar heatmap and computes overview statistics', () => {
    const h1 = makeHabit({
      id: 'h1',
      schedule: { type: 'daily' },
      completedDates: ['2026-12-25', '2026-12-26', '2026-12-27'],
      createdAt: '2026-12-25T08:00:00.000Z',
    });
    const h2 = makeHabit({
      id: 'h2',
      name: 'Drink enough water',
      schedule: { type: 'daily' },
      completedDates: ['2026-12-27'],
      createdAt: '2026-12-27T08:00:00.000Z',
    });

    expect(getHabitCompletionRate(h1, '2026-12-27', 30)).toBe(100);

    const overview = computeHabitsOverview([h1, h2], '2026-12-27');
    expect(overview.completedToday).toBe(2);
    expect(overview.dueToday).toBe(2);
    expect(overview.bestStreakLabel).toBe('3d');
    expect(overview.completionRate30d).toBe(100);
    expect(overview.totalCheckIns).toBe(4);

    const grid = buildHeatmapGrid([h1, h2], '2026-12-27', 16);
    expect(grid).toHaveLength(16);
    const todayCell = grid.flatMap((c) => c.days).find((d) => d.date === '2026-12-27');
    expect(todayCell?.count).toBe(2);
    expect(todayCell?.level).toBe(4);
  });

  it('migrates legacy saved data without habits cleanly', () => {
    const defaults = createDefaultAppData();
    const { habits: _omitted, ...legacy } = defaults;
    const normalized = normalizeAppData(legacy);
    expect(normalized.habits.habits).toEqual([]);
  });
});
