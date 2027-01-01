import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { useAppStore } from '../store/useAppStore';
import { normalizeAppData } from '../services/storage';
import type { AppData } from '../types/app';
import { getBase, getSession, pull, push, setBase } from './cloud';
import { merge, same } from './merge';

let status = '';
const listeners = new Set<() => void>();
const setStatus = (next: string) => { status = next; listeners.forEach((l) => l()); };
export const useSyncStatus = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => status);

export const SYNC_NOW = 'radins-sync-now';

const content = (d: AppData) => ({ ...d, updatedAt: '' });
const isEmpty = (d: AppData) => !d.todo.tasks.length && !d.diary.entries.length && !d.habits.habits.length;

export function useSync() {
  const { data, isLoaded, applySync } = useAppStore();
  const latest = useRef(data);
  latest.current = data;
  const busy = useRef(false);

  const sync = useCallback(async () => {
    const user = getSession()?.user;
    if (!user || !isLoaded || busy.current) return;
    busy.current = true;
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const local = latest.current;
        const row = await pull();
        // An emptied or reset device must not count as "deleted everything".
        const base = isEmpty(local) ? undefined : getBase(user.id);
        const merged = row
          ? normalizeAppData(merge(base && content(base), content(local), content(normalizeAppData(row.data))) as AppData)
          : local;
        if ((!row || !same(content(merged), content(normalizeAppData(row.data)))) && !(await push(merged, row?.updated_at ?? null))) {
          continue;
        }
        // Keep anything typed while the request was in flight.
        applySync((current) =>
          same(content(current), content(merged)) ? current : (merge(content(local), content(current), content(merged)) as AppData),
        );
        setBase(user.id, merged);
        setStatus(`Synced at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
        return;
      }
      setStatus('Sync busy, will retry');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Sync failed');
    } finally {
      busy.current = false;
    }
  }, [isLoaded, applySync]);

  // Shortly after each change
  useEffect(() => {
    const t = window.setTimeout(sync, 3000);
    return () => window.clearTimeout(t);
  }, [data, sync]);

  // Regularly, and when returning to the app
  useEffect(() => {
    const t = window.setInterval(sync, 30_000);
    const events = ['focus', 'online', SYNC_NOW];
    events.forEach((e) => window.addEventListener(e, sync));
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.clearInterval(t);
      events.forEach((e) => window.removeEventListener(e, sync));
      document.removeEventListener('visibilitychange', sync);
    };
  }, [sync]);
}
