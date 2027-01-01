import { useState } from 'react';
import { getSession, signIn, signOut } from './cloud';
import { SYNC_NOW, useSyncStatus } from './useSync';

const field = 'w-full px-2.5 py-2 rounded-md border bg-transparent text-xs select-text';
const border = { borderColor: 'var(--win-border-strong)' };

export function SyncSection() {
  const status = useSyncStatus();
  const [user, setUser] = useState(() => getSession()?.user);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = async () => {
    setError('');
    try {
      setUser((await signIn(email.trim(), password)).user);
      setPassword('');
      window.dispatchEvent(new Event(SYNC_NOW));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign in failed');
    }
  };

  return (
    <section className="space-y-2 text-xs">
      <h3 className="font-semibold uppercase tracking-wider">Sync</h3>
      {user ? (
        <>
          <p>Signed in as {user.email}. {status}</p>
          <button type="button" className={field} style={border} onClick={() => window.dispatchEvent(new Event(SYNC_NOW))}>Sync now</button>
          <button type="button" className={field} style={border} onClick={() => { signOut(); setUser(undefined); }}>Sign out</button>
        </>
      ) : (
        <>
          <input className={field} style={border} type="email" placeholder="Email" aria-label="Sync email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={field} style={border} type="password" placeholder="Password" aria-label="Sync password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void submit()} />
          <button type="button" className={field} style={border} onClick={() => void submit()}>Sign in</button>
          {error && <p role="alert">{error}</p>}
        </>
      )}
    </section>
  );
}
