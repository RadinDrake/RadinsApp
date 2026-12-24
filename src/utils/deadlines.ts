import type { PlanTask, SortOption } from '../types/todo';

export type DeadlineBucket =
  | 'overdue'
  | 'today'
  | 'tomorrow'
  | 'this-week'
  | 'later'
  | 'none';

export interface ParsedDeadline {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number | null;
  minute: number | null;
  hasTime: boolean;
  datePart: string; // YYYY-MM-DD
  timePart: string; // HH:mm or ""
  dateObj: Date; // Local Date (23:59:59.999 if date-only, or exact HH:mm)
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateInput(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function getTodayDateString(now: Date = new Date()): string {
  return formatDateInput(now);
}

export function getTomorrowDateString(now: Date = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return formatDateInput(d);
}

export function getOffsetDateString(daysOffset: number, now: Date = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysOffset);
  return formatDateInput(d);
}

export function combineDeadline(datePart: string, timePart?: string): string | null {
  const trimmedDate = datePart.trim();
  if (!trimmedDate) return null;
  const trimmedTime = (timePart ?? '').trim();
  if (!trimmedTime) return trimmedDate;
  return `${trimmedDate}T${trimmedTime}`;
}

export function parseDeadline(deadline: string | null | undefined): ParsedDeadline | null {
  if (!deadline) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(deadline.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hasTime = match[4] !== undefined && match[5] !== undefined;
  const hour = hasTime ? Number(match[4]) : null;
  const minute = hasTime ? Number(match[5]) : null;

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (hasTime && (hour! < 0 || hour! > 23 || minute! < 0 || minute! > 59)) return null;

  const dateObj = hasTime
    ? new Date(year, month - 1, day, hour!, minute!, 0, 0)
    : new Date(year, month - 1, day, 23, 59, 59, 999);

  if (
    dateObj.getFullYear() !== year ||
    dateObj.getMonth() !== month - 1 ||
    dateObj.getDate() !== day
  ) {
    return null;
  }

  return {
    year,
    month,
    day,
    hour,
    minute,
    hasTime,
    datePart: `${match[1]}-${match[2]}-${match[3]}`,
    timePart: hasTime ? `${match[4]}:${match[5]}` : '',
    dateObj,
  };
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function calendarDayDiff(targetDate: Date, now: Date = new Date()): number {
  const a = startOfDay(targetDate).getTime();
  const b = startOfDay(now).getTime();
  return Math.round((a - b) / (24 * 60 * 60 * 1000));
}

export function getDeadlineBucket(
  deadline: string | null | undefined,
  now: Date = new Date(),
  isCompleted = false,
): DeadlineBucket {
  const parsed = parseDeadline(deadline);
  if (!parsed) return 'none';

  const dayDiff = calendarDayDiff(parsed.dateObj, now);

  if (!isCompleted) {
    if (dayDiff < 0) return 'overdue';
    if (dayDiff === 0 && parsed.hasTime && parsed.dateObj.getTime() < now.getTime()) {
      return 'overdue';
    }
  }

  if (dayDiff < 0) return 'overdue';
  if (dayDiff === 0) return 'today';
  if (dayDiff === 1) return 'tomorrow';
  if (dayDiff <= 7) return 'this-week';
  return 'later';
}

export function isDueTodayOrOverdue(deadline: string | null | undefined, now: Date = new Date()): boolean {
  const bucket = getDeadlineBucket(deadline, now, false);
  return bucket === 'overdue' || bucket === 'today';
}

function formatTimeDisplay(hour: number, minute: number): string {
  const d = new Date(2000, 0, 1, hour, minute);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatDeadlineLabel(
  deadline: string | null | undefined,
  now: Date = new Date(),
  isCompleted = false,
): { text: string; relative: string | null; bucket: DeadlineBucket } {
  const parsed = parseDeadline(deadline);
  if (!parsed) {
    return { text: 'No deadline', relative: null, bucket: 'none' };
  }

  const bucket = getDeadlineBucket(deadline, now, isCompleted);
  const dayDiff = calendarDayDiff(parsed.dateObj, now);
  const timeSuffix = parsed.hasTime ? ` · ${formatTimeDisplay(parsed.hour!, parsed.minute!)}` : '';

  let dateText: string;
  if (dayDiff === 0) {
    dateText = 'Today';
  } else if (dayDiff === 1) {
    dateText = 'Tomorrow';
  } else if (dayDiff === -1) {
    dateText = 'Yesterday';
  } else {
    const sameYear = parsed.year === now.getFullYear();
    dateText = parsed.dateObj.toLocaleDateString([], {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      ...(sameYear ? {} : { year: 'numeric' }),
    });
  }

  let relative: string | null = null;
  if (!isCompleted) {
    if (bucket === 'overdue') {
      if (dayDiff < -1) {
        relative = `${Math.abs(dayDiff)} days overdue`;
      } else if (dayDiff === -1) {
        relative = '1 day overdue';
      } else {
        const minsLate = Math.max(1, Math.round((now.getTime() - parsed.dateObj.getTime()) / 60000));
        if (minsLate < 60) {
          relative = `${minsLate}m overdue`;
        } else {
          relative = `${Math.round(minsLate / 60)}h overdue`;
        }
      }
    } else if (dayDiff === 0 && parsed.hasTime) {
      const minsLeft = Math.max(1, Math.round((parsed.dateObj.getTime() - now.getTime()) / 60000));
      if (minsLeft < 60) {
        relative = `in ${minsLeft}m`;
      } else {
        relative = `in ${Math.round(minsLeft / 60)}h`;
      }
    } else if (dayDiff > 1 && dayDiff <= 14) {
      relative = `in ${dayDiff} days`;
    }
  }

  return {
    text: `${dateText}${timeSuffix}`,
    relative,
    bucket,
  };
}

export function sortTasks(tasks: PlanTask[], sortBy: SortOption): PlanTask[] {
  return [...tasks].sort((a, b) => {
    // Incomplete tasks always come before completed tasks
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }

    if (sortBy === 'deadline') {
      const pa = parseDeadline(a.deadline);
      const pb = parseDeadline(b.deadline);
      if (pa && pb) {
        const diff = pa.dateObj.getTime() - pb.dateObj.getTime();
        if (diff !== 0) return diff;
      } else if (pa && !pb) {
        return -1;
      } else if (!pa && pb) {
        return 1;
      }
      if (a.important !== b.important) return a.important ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    }

    if (sortBy === 'important') {
      if (a.important !== b.important) return a.important ? -1 : 1;
      const pa = parseDeadline(a.deadline);
      const pb = parseDeadline(b.deadline);
      if (pa && pb) return pa.dateObj.getTime() - pb.dateObj.getTime();
      if (pa) return -1;
      if (pb) return 1;
      return b.createdAt.localeCompare(a.createdAt);
    }

    if (sortBy === 'alphabetical') {
      return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
    }

    // 'created' - newest first
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export const DEADLINE_GROUP_ORDER: DeadlineBucket[] = [
  'overdue',
  'today',
  'tomorrow',
  'this-week',
  'later',
  'none',
];

export const DEADLINE_GROUP_LABELS: Record<DeadlineBucket, string> = {
  overdue: 'Overdue',
  today: 'Due Today',
  tomorrow: 'Tomorrow',
  'this-week': 'Next 7 Days',
  later: 'Later',
  none: 'No Deadline',
};
