import type { AppData } from '../types/app';

// The publishable key is meant to ship inside apps; row level security protects the data.
const URL_BASE = 'https://nigcmschmnkgzqrgqofu.supabase.co';
const KEY = 'sb_publishable_0zYcIb8oxd54O5ubRMiAhQ_EHLfjvKK';
const SESSION = 'radins-sync-session';
const BASE = 'radins-sync-base';

interface Session { access_token: string; refresh_token: string; expires_at: number; user: { id: string; email: string } }

const read = <T>(key: string): T | null => {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T; } catch { return null; }
};

export const getSession = () => read<Session>(SESSION);

async function auth(grant: 'password' | 'refresh_token', body: object): Promise<Session> {
  const res = await fetch(`${URL_BASE}/auth/v1/token?grant_type=${grant}`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.msg ?? json.error_description ?? 'Sign in failed');
  localStorage.setItem(SESSION, JSON.stringify(json));
  return json;
}

export const signIn = (email: string, password: string) => auth('password', { email, password });

export function signOut() {
  localStorage.removeItem(SESSION);
  localStorage.removeItem(BASE);
}

export const getBase = (userId: string) => {
  const saved = read<{ userId: string; data: AppData }>(BASE);
  return saved?.userId === userId ? saved.data : undefined;
};
export const setBase = (userId: string, data: AppData) => localStorage.setItem(BASE, JSON.stringify({ userId, data }));

async function session(): Promise<Session> {
  const s = getSession();
  if (!s) throw new Error('Not signed in');
  return s.expires_at * 1000 > Date.now() + 60_000 ? s : auth('refresh_token', { refresh_token: s.refresh_token });
}

async function rest(query: string, init: RequestInit = {}) {
  const s = await session();
  return fetch(`${URL_BASE}/rest/v1/app_data${query}`, {
    ...init,
    headers: { apikey: KEY, Authorization: `Bearer ${s.access_token}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
  });
}

export async function pull(): Promise<{ data: AppData; updated_at: string } | null> {
  const res = await rest('?select=data,updated_at');
  if (!res.ok) throw new Error(`Could not read cloud data (${res.status})`);
  return (await res.json())[0] ?? null;
}

/** Returns false if the other device saved first, so the caller can merge again. */
export async function push(data: AppData, previous: string | null): Promise<boolean> {
  const body = JSON.stringify({ data, updated_at: new Date().toISOString() });
  const res = previous
    ? await rest(`?updated_at=eq.${encodeURIComponent(previous)}`, { method: 'PATCH', body })
    : await rest('', { method: 'POST', body });
  if (res.status === 409) return false;
  if (!res.ok) throw new Error(`Could not save to cloud (${res.status})`);
  return (await res.json()).length > 0;
}
