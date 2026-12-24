import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { FileDataStore } from '../electron/storage';
import { createDefaultAppData } from '../src/services/storage';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'radins-app-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('FileDataStore atomic disk persistence', () => {
  it('saves and reloads plans with deadlines from disk', () => {
    const dir = makeTempDir();
    const store = new FileDataStore(dir);

    expect(store.load()).toBeNull();

    const data = createDefaultAppData();
    data.todo.tasks.push({
      id: 'task-1',
      title: 'Finish university report',
      completed: false,
      completedAt: null,
      important: true,
      myDay: true,
      deadline: '2026-12-28T18:00',
      notes: 'Include appendix charts',
      steps: [{ id: 's1', title: 'Draft outline', completed: true }],
      listId: 'list-work',
      createdAt: '2026-12-24T10:00:00.000Z',
      updatedAt: '2026-12-24T10:00:00.000Z',
    });

    const res = store.save(data);
    expect(res.savedAt).toBeTruthy();

    const reloaded = store.load();
    expect(reloaded).not.toBeNull();
    expect(reloaded?.todo.tasks).toHaveLength(1);
    expect(reloaded?.todo.tasks[0].title).toBe('Finish university report');
    expect(reloaded?.todo.tasks[0].deadline).toBe('2026-12-28T18:00');
  });

  it('recovers automatically from backup file if primary JSON is corrupted', () => {
    const dir = makeTempDir();
    const store = new FileDataStore(dir);

    const first = createDefaultAppData();
    first.todo.tasks.push({
      id: 'task-backup',
      title: 'Important deadline plan',
      completed: false,
      completedAt: null,
      important: false,
      myDay: false,
      deadline: '2026-12-29',
      notes: '',
      steps: [],
      listId: 'list-personal',
      createdAt: '2026-12-24T10:00:00.000Z',
      updatedAt: '2026-12-24T10:00:00.000Z',
    });

    store.save(first);
    // Second save creates .bak.json from first
    store.save(first);
    expect(fs.existsSync(store.backupPath)).toBe(true);

    // Corrupt primary file
    fs.writeFileSync(store.filePath, '{ broken json !!!', 'utf-8');

    const recovered = store.load();
    expect(recovered).not.toBeNull();
    expect(recovered?.todo.tasks[0].title).toBe('Important deadline plan');
    expect(recovered?.todo.tasks[0].deadline).toBe('2026-12-29');
  });
});
