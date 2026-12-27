import type { Habit, HabitColor, HabitSchedule } from '../types/habits';

export const DAY_SHORT_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const DAY_TINY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

export const HABIT_COLOR_MAP: Record<HabitColor, { hex: string; soft: string; label: string }> = {
  orange: { hex: '#e95420', soft: 'rgba(233, 84, 32, 0.14)', label: 'Orange' },
  emerald: { hex: '#10b981', soft: 'rgba(16, 185, 129, 0.14)', label: 'Emerald' },
  blue: { hex: '#3b82f6', soft: 'rgba(59, 130, 246, 0.14)', label: 'Blue' },
  purple: { hex: '#8b5cf6', soft: 'rgba(139, 92, 246, 0.14)', label: 'Purple' },
  amber: { hex: '#f59e0b', soft: 'rgba(245, 158, 11, 0.16)', label: 'Amber' },
  rose: { hex: '#f43f5e', soft: 'rgba(244, 63, 94, 0.14)', label: 'Rose' },
};

export function toLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function addDays(dateStr: string, deltaDays: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + deltaDays);
  return toLocalDateString(d);
}

/** Monday-based week start (YYYY-MM-DD) for weekly habit tracking. */
export function getWeekStartMonday(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  const dow = d.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  d.setDate(d.getDate() + diffToMonday);
  return toLocalDateString(d);
}

export function isHabitScheduledOnDate(habit: Habit, dateStr: string): boolean {
  const dow = parseLocalDate(dateStr).getDay();
  switch (habit.schedule.type) {
    case 'daily':
      return true;
    case 'weekdays':
      return dow >= 1 && dow <= 5;
    case 'custom-days': {
      const days = habit.schedule.daysOfWeek ?? [];
      return days.length > 0 ? days.includes(dow) : true;
    }
    case 'weekly-target':
      return true;
  }
}

export function isWeeklyHabit(habit: Habit): boolean {
  return habit.schedule.type === 'weekly-target';
}

export function formatScheduleLabel(schedule: HabitSchedule): string {
  switch (schedule.type) {
    case 'daily':
      return 'Every day';
    case 'weekdays':
      return 'Weekdays';
    case 'custom-days': {
      const days = [...new Set(schedule.daysOfWeek ?? [])].sort((a, b) => {
        // Order Mon..Sun
        const oa = a === 0 ? 7 : a;
        const ob = b === 0 ? 7 : b;
        return oa - ob;
      });
      if (days.length === 0 || days.length === 7) return 'Every day';
      return days.map((d) => DAY_SHORT_LABELS[d]).join(', ');
    }
    case 'weekly-target': {
      const target = Math.max(1, Math.min(7, Math.round(schedule.timesPerWeek ?? 3)));
      return `${target}× / week`;
    }
  }
}

export interface HabitStreakInfo {
  current: number;
  best: number;
  unit: 'day' | 'week';
  thisWeekCount: number;
  thisWeekTarget: number | null;
}

export function getHabitStreaks(habit: Habit, todayStr: string = toLocalDateString()): HabitStreakInfo {
  const completedSet = new Set(habit.completedDates);
  const currentWeekStart = getWeekStartMonday(todayStr);

  // Count completions during the current Mon..Sun week
  let thisWeekCount = 0;
  for (let i = 0; i < 7; i++) {
    const day = addDays(currentWeekStart, i);
    if (completedSet.has(day)) thisWeekCount++;
  }

  if (habit.schedule.type === 'weekly-target') {
    const target = Math.max(1, Math.min(7, Math.round(habit.schedule.timesPerWeek ?? 3)));
    const weekCounts = new Map<string, number>();
    for (const d of completedSet) {
      if (d > todayStr) continue;
      const ws = getWeekStartMonday(d);
      weekCounts.set(ws, (weekCounts.get(ws) ?? 0) + 1);
    }

    // Current weekly streak: include current week if target met; otherwise check starting last week
    let current = 0;
    let cursor = (weekCounts.get(currentWeekStart) ?? 0) >= target
      ? currentWeekStart
      : addDays(currentWeekStart, -7);

    while ((weekCounts.get(cursor) ?? 0) >= target) {
      current++;
      cursor = addDays(cursor, -7);
    }

    // Best weekly streak across all weeks with data
    const qualifiedWeeks = [...weekCounts.entries()]
      .filter(([, count]) => count >= target)
      .map(([ws]) => ws)
      .sort();

    let best = 0;
    let run = 0;
    let prevWeek: string | null = null;
    for (const ws of qualifiedWeeks) {
      if (prevWeek && addDays(prevWeek, 7) === ws) {
        run++;
      } else {
        run = 1;
      }
      if (run > best) best = run;
      prevWeek = ws;
    }

    return {
      current,
      best: Math.max(best, current),
      unit: 'week',
      thisWeekCount,
      thisWeekTarget: target,
    };
  }

  // Day-scheduled habits (daily, weekdays, custom-days)
  let current = 0;
  let cursor = todayStr;

  // If today is scheduled and done, count from today; otherwise start from yesterday
  if (isHabitScheduledOnDate(habit, todayStr) && completedSet.has(todayStr)) {
    current = 1;
    cursor = addDays(todayStr, -1);
  } else {
    cursor = addDays(todayStr, -1);
  }

  for (let steps = 0; steps < 3650; steps++) {
    if (isHabitScheduledOnDate(habit, cursor)) {
      if (completedSet.has(cursor)) {
        current++;
      } else {
        break;
      }
    }
    cursor = addDays(cursor, -1);
  }

  // Best day streak from earliest completed date through today
  const pastDates = [...completedSet].filter((d) => d <= todayStr).sort();
  let best = current;
  if (pastDates.length > 0) {
    let scan = pastDates[0];
    let run = 0;
    let guard = 0;
    while (scan <= todayStr && guard < 4000) {
      if (isHabitScheduledOnDate(habit, scan)) {
        if (completedSet.has(scan)) {
          run++;
          if (run > best) best = run;
        } else {
          run = 0;
        }
      }
      scan = addDays(scan, 1);
      guard++;
    }
  }

  return {
    current,
    best,
    unit: 'day',
    thisWeekCount,
    thisWeekTarget: null,
  };
}

/**
 * Returns completion rate (0..100) over the last `windowDays` days,
 * starting no earlier than the habit's creation date or first recorded check-in.
 */
export function getHabitCompletionRate(
  habit: Habit,
  todayStr: string = toLocalDateString(),
  windowDays = 30,
): number {
  const completedSet = new Set(habit.completedDates.filter((d) => d <= todayStr));
  const createdDateStr = habit.createdAt ? toLocalDateString(new Date(habit.createdAt)) : todayStr;
  const earliestCompleted = [...completedSet].sort()[0];
  const habitStart =
    earliestCompleted && earliestCompleted < createdDateStr ? earliestCompleted : createdDateStr;
  const windowStart = addDays(todayStr, -(windowDays - 1));
  const effectiveStart = habitStart > windowStart ? habitStart : windowStart;

  if (habit.schedule.type === 'weekly-target') {
    const target = Math.max(1, Math.min(7, Math.round(habit.schedule.timesPerWeek ?? 3)));
    let totalDays = 0;
    let completedInRange = 0;
    let d = effectiveStart;
    while (d <= todayStr && totalDays < 366) {
      totalDays++;
      if (completedSet.has(d)) completedInRange++;
      d = addDays(d, 1);
    }
    const expected = Math.max(1, (totalDays / 7) * target);
    return Math.min(100, Math.round((completedInRange / expected) * 100));
  }

  let scheduledCount = 0;
  let completedScheduledCount = 0;
  let d = effectiveStart;
  let guard = 0;
  while (d <= todayStr && guard < 366) {
    if (isHabitScheduledOnDate(habit, d)) {
      scheduledCount++;
      if (completedSet.has(d)) completedScheduledCount++;
    }
    d = addDays(d, 1);
    guard++;
  }

  if (scheduledCount === 0) return completedSet.has(todayStr) ? 100 : 0;
  return Math.min(100, Math.round((completedScheduledCount / scheduledCount) * 100));
}

export interface RecentDaySlot {
  date: string;
  dayLetter: string;
  dayShort: string;
  dayNumber: number;
  isToday: boolean;
}

export function getRecentDays(todayStr: string = toLocalDateString(), count = 7): RecentDaySlot[] {
  const slots: RecentDaySlot[] = [];
  for (let offset = -(count - 1); offset <= 0; offset++) {
    const date = addDays(todayStr, offset);
    const d = parseLocalDate(date);
    const dow = d.getDay();
    slots.push({
      date,
      dayLetter: DAY_TINY_LABELS[dow],
      dayShort: DAY_SHORT_LABELS[dow],
      dayNumber: d.getDate(),
      isToday: date === todayStr,
    });
  }
  return slots;
}

export interface HeatmapCell {
  date: string;
  count: number;
  dueCount: number;
  level: 0 | 1 | 2 | 3 | 4;
  isToday: boolean;
  isFuture: boolean;
}

export interface HeatmapWeekColumn {
  weekStart: string;
  monthLabel: string | null;
  days: HeatmapCell[]; // Mon..Sun (7 entries)
}

export function buildHeatmapGrid(
  habits: Habit[],
  todayStr: string = toLocalDateString(),
  weeks = 16,
  filterHabitId?: string | null,
): HeatmapWeekColumn[] {
  const targetHabits = filterHabitId
    ? habits.filter((h) => h.id === filterHabitId)
    : habits;

  const completedSets = targetHabits.map((h) => new Set(h.completedDates));

  const currentWeekMonday = getWeekStartMonday(todayStr);
  const firstWeekMonday = addDays(currentWeekMonday, -((weeks - 1) * 7));

  const columns: HeatmapWeekColumn[] = [];
  let lastMonth = -1;

  for (let w = 0; w < weeks; w++) {
    const weekStart = addDays(firstWeekMonday, w * 7);
    const startDate = parseLocalDate(weekStart);
    const month = startDate.getMonth();
    const monthLabel =
      month !== lastMonth
        ? startDate.toLocaleDateString('en-US', { month: 'short' })
        : null;
    lastMonth = month;

    const days: HeatmapCell[] = [];
    for (let dIdx = 0; dIdx < 7; dIdx++) {
      const date = addDays(weekStart, dIdx);
      const isFuture = date > todayStr;
      let count = 0;
      let dueCount = 0;

      if (!isFuture) {
        for (let i = 0; i < targetHabits.length; i++) {
          const habit = targetHabits[i];
          const done = completedSets[i].has(date);
          if (done) count++;
          if (isHabitScheduledOnDate(habit, date)) dueCount++;
        }
      }

      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (!isFuture && count > 0) {
        if (targetHabits.length === 1) {
          level = 4;
        } else {
          const denom = Math.max(1, dueCount);
          const ratio = count / denom;
          if (ratio >= 0.85) level = 4;
          else if (ratio >= 0.55) level = 3;
          else if (ratio >= 0.3) level = 2;
          else level = 1;
        }
      }

      days.push({
        date,
        count,
        dueCount,
        level,
        isToday: date === todayStr,
        isFuture,
      });
    }

    columns.push({ weekStart, monthLabel, days });
  }

  return columns;
}

export interface HabitsOverviewStats {
  completedToday: number;
  dueToday: number;
  bestStreakLabel: string;
  completionRate30d: number;
  totalCheckIns: number;
}

export function computeHabitsOverview(
  habits: Habit[],
  todayStr: string = toLocalDateString(),
): HabitsOverviewStats {
  if (habits.length === 0) {
    return {
      completedToday: 0,
      dueToday: 0,
      bestStreakLabel: '0d',
      completionRate30d: 0,
      totalCheckIns: 0,
    };
  }

  let completedToday = 0;
  let dueToday = 0;
  let bestDayStreak = 0;
  let bestWeekStreak = 0;
  let totalRate = 0;
  let totalCheckIns = 0;

  for (const habit of habits) {
    totalCheckIns += habit.completedDates.length;
    const doneToday = habit.completedDates.includes(todayStr);
    const streak = getHabitStreaks(habit, todayStr);

    if (habit.schedule.type === 'weekly-target') {
      if (doneToday) completedToday++;
      const target = streak.thisWeekTarget ?? 3;
      if (doneToday || streak.thisWeekCount < target) {
        dueToday++;
      }
      if (streak.current > bestWeekStreak) bestWeekStreak = streak.current;
    } else {
      if (isHabitScheduledOnDate(habit, todayStr)) {
        dueToday++;
        if (doneToday) completedToday++;
      } else if (doneToday) {
        completedToday++;
        dueToday++;
      }
      if (streak.current > bestDayStreak) bestDayStreak = streak.current;
    }

    totalRate += getHabitCompletionRate(habit, todayStr, 30);
  }

  const bestStreakLabel =
    bestDayStreak > 0
      ? `${bestDayStreak}d`
      : bestWeekStreak > 0
        ? `${bestWeekStreak}w`
        : '0d';

  return {
    completedToday,
    dueToday,
    bestStreakLabel,
    completionRate30d: Math.round(totalRate / habits.length),
    totalCheckIns,
  };
}
