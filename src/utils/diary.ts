import type { DiaryEntry } from '../types/diary';
import { formatDateInput, parseDeadline } from './deadlines';

export function formatTimeStamp(now: Date = new Date()): string {
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Appends a new diary passage to any earlier text for the day without overwriting it.
 */
export function appendDiaryText(
  existingContent: string,
  addition: string,
  options?: { includeTimestamp?: boolean; now?: Date },
): string {
  const cleanAddition = addition.trim();
  if (!cleanAddition) return existingContent;

  const includeTimestamp = options?.includeTimestamp ?? true;
  const stamp = includeTimestamp ? `[${formatTimeStamp(options?.now)}]\n` : '';
  const block = `${stamp}${cleanAddition}`;

  const cleanExisting = existingContent.trimEnd();
  if (!cleanExisting) {
    return block;
  }

  return `${cleanExisting}\n\n${block}`;
}

export function formatDiaryDateHeading(dateStr: string): string {
  const parsed = parseDeadline(dateStr);
  if (!parsed) return dateStr;
  const d = new Date(parsed.year, parsed.month - 1, parsed.day);
  return d.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDiaryDateShort(dateStr: string, now: Date = new Date()): string {
  const todayStr = formatDateInput(now);
  if (dateStr === todayStr) return 'Today';

  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (dateStr === formatDateInput(yesterday)) return 'Yesterday';

  const parsed = parseDeadline(dateStr);
  if (!parsed) return dateStr;
  const d = new Date(parsed.year, parsed.month - 1, parsed.day);
  const sameYear = parsed.year === now.getFullYear();

  return d.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

export function getEntryPreview(entry: DiaryEntry): string {
  const lines = entry.content
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !/^\[\d{2}:\d{2}\]$/.test(line));
  if (lines[0]) return lines[0];
  if (entry.lessonOfTheDay?.trim()) return `Lesson: ${entry.lessonOfTheDay.trim()}`;
  return 'Empty entry';
}

export function calculateDiaryStreak(entries: DiaryEntry[], now: Date = new Date()): number {
  const writtenDates = new Set(
    entries
      .filter((e) => e.content.trim().length > 0 || (e.lessonOfTheDay ?? '').trim().length > 0)
      .map((e) => e.date),
  );
  if (writtenDates.size === 0) return 0;

  let cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!writtenDates.has(formatDateInput(cursor))) {
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
    if (!writtenDates.has(formatDateInput(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (writtenDates.has(formatDateInput(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  }
  return streak;
}
