import { describe, expect, it } from 'vitest';
import { createDefaultAppData, normalizeAppData } from '../src/services/storage';
import type { DiaryEntry } from '../src/types/diary';
import {
  appendDiaryText,
  calculateDiaryStreak,
  countWords,
  getEntryPreview,
} from '../src/utils/diary';

function makeEntry(date: string, content: string): DiaryEntry {
  return {
    id: `d-${date}`,
    date,
    title: '',
    content,
    mood: null,
    additionsCount: 1,
    createdAt: `${date}T10:00:00.000Z`,
    updatedAt: `${date}T10:00:00.000Z`,
  };
}

describe('diary utilities', () => {
  it('appends new passages cleanly to earlier text with optional timestamps', () => {
    const morning = new Date(2026, 11, 24, 9, 15);
    const afternoon = new Date(2026, 11, 24, 15, 42);

    const first = appendDiaryText('', 'Started my morning with coffee.', {
      includeTimestamp: true,
      now: morning,
    });
    expect(first).toBe('[09:15]\nStarted my morning with coffee.');

    const second = appendDiaryText(first, 'Finished the big report before lunch!', {
      includeTimestamp: true,
      now: afternoon,
    });
    expect(second).toBe(
      '[09:15]\nStarted my morning with coffee.\n\n[15:42]\nFinished the big report before lunch!',
    );

    const plain = appendDiaryText('First line.', 'Second line.', {
      includeTimestamp: false,
    });
    expect(plain).toBe('First line.\n\nSecond line.');

    expect(appendDiaryText(second, '   ')).toBe(second);
  });

  it('counts words excluding timestamp headers, builds clean previews, and computes writing streaks', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('Hello world\nfrom diary')).toBe(4);
    expect(countWords('[09:15]\nHello world\n\n[15:42]\nfrom diary')).toBe(4);

    const entry = makeEntry('2026-12-24', '[09:15]\nFirst real line\nSecond line');
    expect(getEntryPreview(entry)).toBe('First real line');

    const now = new Date(2026, 11, 24, 18, 0);
    const entries = [
      makeEntry('2026-12-24', 'Today'),
      makeEntry('2026-12-23', 'Yesterday'),
      makeEntry('2026-12-22', 'Two days ago'),
      makeEntry('2026-12-20', 'Gap before this'),
    ];
    expect(calculateDiaryStreak(entries, now)).toBe(3);
  });

  it('migrates legacy saved data without diary field while preserving existing plans', () => {
    const base = createDefaultAppData();
    base.todo.tasks.push({
      id: 'legacy-task',
      title: 'Existing plan before diary update',
      completed: false,
      completedAt: null,
      important: true,
      myDay: false,
      deadline: '2026-12-30',
      notes: '',
      steps: [],
      listId: 'list-personal',
      createdAt: '2026-12-24T08:00:00.000Z',
      updatedAt: '2026-12-24T08:00:00.000Z',
    });

    const legacyWithoutDiary = {
      schemaVersion: 1 as const,
      updatedAt: base.updatedAt,
      settings: base.settings,
      todo: base.todo,
    };

    const normalized = normalizeAppData(legacyWithoutDiary);
    expect(normalized.todo.tasks).toHaveLength(1);
    expect(normalized.todo.tasks[0].title).toBe('Existing plan before diary update');
    expect(normalized.diary.entries).toEqual([]);
    expect(normalized.diary.includeTimestamps).toBe(true);
  });
});
