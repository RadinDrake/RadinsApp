import fs from 'node:fs';
import path from 'node:path';
import type { AppData } from '../src/types/app';

const DATA_FILENAME = 'radins-app-data.json';
const BACKUP_FILENAME = 'radins-app-data.bak.json';
const TEMP_FILENAME = 'radins-app-data.tmp.json';

export function isValidAppData(value: unknown): value is AppData {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AppData>;
  if (candidate.schemaVersion !== 1) return false;
  if (!candidate.settings || typeof candidate.settings !== 'object') return false;
  if (!candidate.todo || typeof candidate.todo !== 'object') return false;
  if (!Array.isArray(candidate.todo.lists) || !Array.isArray(candidate.todo.tasks)) return false;
  return true;
}

export class FileDataStore {
  readonly directory: string;
  readonly filePath: string;
  readonly backupPath: string;
  private readonly tempPath: string;

  constructor(directory: string) {
    this.directory = directory;
    this.filePath = path.join(directory, DATA_FILENAME);
    this.backupPath = path.join(directory, BACKUP_FILENAME);
    this.tempPath = path.join(directory, TEMP_FILENAME);
  }

  private ensureDir(): void {
    fs.mkdirSync(this.directory, { recursive: true });
  }

  private tryReadFile(targetPath: string): AppData | null {
    try {
      if (!fs.existsSync(targetPath)) return null;
      const raw = fs.readFileSync(targetPath, 'utf-8');
      const parsed: unknown = JSON.parse(raw);
      return isValidAppData(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  load(): AppData | null {
    this.ensureDir();
    const primary = this.tryReadFile(this.filePath);
    if (primary) return primary;

    const backup = this.tryReadFile(this.backupPath);
    if (backup) {
      // Restore primary from backup automatically
      try {
        this.save(backup);
      } catch {
        // Ignore restore write error; still return recovered backup
      }
      return backup;
    }

    return null;
  }

  save(data: AppData): { savedAt: string } {
    if (!isValidAppData(data)) {
      throw new Error('Invalid application data payload');
    }

    this.ensureDir();
    const savedAt = new Date().toISOString();
    const payload: AppData = { ...data, updatedAt: savedAt };
    const serialized = JSON.stringify(payload, null, 2);

    // 1. Write to temporary file first
    fs.writeFileSync(this.tempPath, serialized, 'utf-8');

    // 2. Preserve existing valid data file as backup
    if (fs.existsSync(this.filePath)) {
      try {
        fs.copyFileSync(this.filePath, this.backupPath);
      } catch {
        // Non-fatal if backup copy fails
      }
    }

    // 3. Atomically replace primary file (Windows rename can occasionally fail if locked, so fallback cleanly)
    try {
      fs.renameSync(this.tempPath, this.filePath);
    } catch {
      fs.copyFileSync(this.tempPath, this.filePath);
      try {
        fs.unlinkSync(this.tempPath);
      } catch {
        // Ignore cleanup failure
      }
    }

    return { savedAt };
  }
}
