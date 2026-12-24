import type { RepeatMode } from '../types/music';

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const padSecs = String(secs).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${padSecs}`;
  }
  return `${mins}:${padSecs}`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function pickNextTrackIndex(
  tracksLength: number,
  currentIndex: number,
  shuffle: boolean,
  repeat: RepeatMode,
  rng: () => number = Math.random,
): number | null {
  if (tracksLength <= 0) return null;
  if (tracksLength === 1) {
    return repeat === 'off' ? null : 0;
  }

  if (shuffle) {
    let next = Math.floor(rng() * (tracksLength - 1));
    if (next >= currentIndex) {
      next += 1;
    }
    return next;
  }

  const next = currentIndex + 1;
  if (next < tracksLength) return next;
  return repeat === 'all' || repeat === 'one' ? 0 : null;
}

export function pickPreviousTrackIndex(
  tracksLength: number,
  currentIndex: number,
  historyIds: string[],
  trackIds: string[],
): number | null {
  if (tracksLength <= 0) return null;

  for (let i = historyIds.length - 1; i >= 0; i -= 1) {
    const idx = trackIds.indexOf(historyIds[i]);
    if (idx !== -1 && idx !== currentIndex) {
      return idx;
    }
  }

  if (currentIndex <= 0) {
    return tracksLength - 1;
  }
  return currentIndex - 1;
}
