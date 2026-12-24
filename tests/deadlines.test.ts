import { describe, expect, it } from 'vitest';
import {
  combineDeadline,
  formatDeadlineLabel,
  getDeadlineBucket,
  parseDeadline,
  sortTasks,
} from '../src/utils/deadlines';
import type { PlanTask } from '../src/types/todo';

function makeTask(overrides: Partial<PlanTask>): PlanTask {
  return {
    id: overrides.id ?? 't1',
    title: overrides.title ?? 'Sample Plan',
    completed: overrides.completed ?? false,
    completedAt: null,
    important: overrides.important ?? false,
    myDay: false,
    deadline: overrides.deadline ?? null,
    notes: '',
    steps: [],
    listId: 'list-personal',
    createdAt: overrides.createdAt ?? '2026-12-20T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
  };
}

describe('deadlines utilities', () => {
  const fixedNow = new Date(2026, 11, 24, 14, 0, 0); // Dec 24, 2026 14:00 local

  it('combines and parses date-only and date+time deadlines without timezone drift', () => {
    expect(combineDeadline('2026-12-25')).toBe('2026-12-25');
    expect(combineDeadline('2026-12-25', '09:30')).toBe('2026-12-25T09:30');
    expect(combineDeadline('')).toBeNull();

    const dateOnly = parseDeadline('2026-12-25');
    expect(dateOnly).not.toBeNull();
    expect(dateOnly?.hasTime).toBe(false);
    expect(dateOnly?.year).toBe(2026);
    expect(dateOnly?.month).toBe(12);
    expect(dateOnly?.day).toBe(25);

    const withTime = parseDeadline('2026-12-25T09:30');
    expect(withTime).not.toBeNull();
    expect(withTime?.hasTime).toBe(true);
    expect(withTime?.hour).toBe(9);
    expect(withTime?.minute).toBe(30);

    expect(parseDeadline('2026-02-31')).toBeNull();
    expect(parseDeadline('invalid')).toBeNull();
  });

  it('buckets deadlines accurately into overdue, today, tomorrow, this-week, later, and none', () => {
    expect(getDeadlineBucket(null, fixedNow)).toBe('none');
    expect(getDeadlineBucket('2026-12-23', fixedNow)).toBe('overdue');
    expect(getDeadlineBucket('2026-12-24T13:00', fixedNow)).toBe('overdue');
    expect(getDeadlineBucket('2026-12-24T16:30', fixedNow)).toBe('today');
    expect(getDeadlineBucket('2026-12-24', fixedNow)).toBe('today');
    expect(getDeadlineBucket('2026-12-25', fixedNow)).toBe('tomorrow');
    expect(getDeadlineBucket('2026-12-30', fixedNow)).toBe('this-week');
    expect(getDeadlineBucket('2027-01-15', fixedNow)).toBe('later');
  });

  it('formats human-readable labels and relative countdowns', () => {
    const overdue = formatDeadlineLabel('2026-12-22', fixedNow);
    expect(overdue.bucket).toBe('overdue');
    expect(overdue.relative).toBe('2 days overdue');

    const dueSoon = formatDeadlineLabel('2026-12-24T16:00', fixedNow);
    expect(dueSoon.bucket).toBe('today');
    expect(dueSoon.text).toContain('Today');
    expect(dueSoon.relative).toBe('in 2h');

    const tomorrow = formatDeadlineLabel('2026-12-25', fixedNow);
    expect(tomorrow.text).toBe('Tomorrow');
  });

  it('sorts tasks by earliest deadline first, placing tasks without deadlines after dated ones', () => {
    const tasks: PlanTask[] = [
      makeTask({ id: 'no-date', title: 'No Date', deadline: null }),
      makeTask({ id: 'later', title: 'Later', deadline: '2026-12-30' }),
      makeTask({ id: 'earliest', title: 'Earliest', deadline: '2026-12-24T09:00' }),
      makeTask({ id: 'done', title: 'Completed Earlier', deadline: '2026-12-20', completed: true }),
    ];

    const sorted = sortTasks(tasks, 'deadline');
    expect(sorted.map((t) => t.id)).toEqual(['earliest', 'later', 'no-date', 'done']);
  });
});
