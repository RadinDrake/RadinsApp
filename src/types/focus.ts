export type FocusPresetId = '25-5' | '50-10' | 'custom';

export type FocusPhase = 'focus' | 'break';

export interface FocusSession {
  id: string;
  taskId: string | null;
  taskTitle: string | null;
  preset: FocusPresetId;
  plannedMinutes: number;
  /** Actual time spent focusing in seconds */
  durationSeconds: number;
  completedEarly: boolean;
  taskCompleted: boolean;
  /** Local calendar date "YYYY-MM-DD" */
  date: string;
  startedAt: string;
  endedAt: string;
}

export interface FocusData {
  preset: FocusPresetId;
  customFocusMinutes: number;
  customBreakMinutes: number;
  selectedTaskId: string | null;
  sessions: FocusSession[];
}
