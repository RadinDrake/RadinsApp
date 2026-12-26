import type { FocusPresetId, FocusSession } from '../types/focus';
import { formatDateInput } from './deadlines';

export interface PresetDurations {
  focusMinutes: number;
  breakMinutes: number;
}

export function getPresetDurations(
  preset: FocusPresetId,
  customFocusMinutes: number,
  customBreakMinutes: number,
): PresetDurations {
  if (preset === '25-5') return { focusMinutes: 25, breakMinutes: 5 };
  if (preset === '50-10') return { focusMinutes: 50, breakMinutes: 10 };
  return {
    focusMinutes: Math.max(1, Math.min(180, Math.round(customFocusMinutes || 25))),
    breakMinutes: Math.max(1, Math.min(60, Math.round(customBreakMinutes || 5))),
  };
}

export function formatTimerDisplay(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatFocusDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  if (safe < 60) {
    return `${safe}s`;
  }
  const totalMins = Math.floor(safe / 60);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours === 0) {
    return `${mins}m`;
  }
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function computeFocusStats(sessions: FocusSession[], now: Date = new Date()): {
  todaySeconds: number;
  weekSeconds: number;
  totalSeconds: number;
  todaySessions: number;
  totalSessions: number;
} {
  const todayStr = formatDateInput(now);
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
  const weekStartStr = formatDateInput(weekStart);

  let todaySeconds = 0;
  let weekSeconds = 0;
  let totalSeconds = 0;
  let todaySessions = 0;

  for (const s of sessions) {
    const secs = Math.max(0, s.durationSeconds || 0);
    totalSeconds += secs;
    if (s.date === todayStr) {
      todaySeconds += secs;
      todaySessions += 1;
    }
    if (s.date >= weekStartStr && s.date <= todayStr) {
      weekSeconds += secs;
    }
  }

  return {
    todaySeconds,
    weekSeconds,
    totalSeconds,
    todaySessions,
    totalSessions: sessions.length,
  };
}
