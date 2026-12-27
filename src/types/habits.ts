export type HabitScheduleType = 'daily' | 'weekdays' | 'custom-days' | 'weekly-target';

export type HabitColor = 'orange' | 'emerald' | 'blue' | 'purple' | 'amber' | 'rose';

export interface HabitSchedule {
  type: HabitScheduleType;
  /** Used when type === 'custom-days': 0 = Sun, 1 = Mon, ..., 6 = Sat */
  daysOfWeek?: number[];
  /** Used when type === 'weekly-target': 1..7 times per week */
  timesPerWeek?: number;
}

export interface Habit {
  id: string;
  name: string;
  color: HabitColor;
  schedule: HabitSchedule;
  /** Unique local YYYY-MM-DD dates completed */
  completedDates: string[];
  createdAt: string;
}

export interface HabitsData {
  habits: Habit[];
}
