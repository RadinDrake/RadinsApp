type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);

/** Deep equality that ignores key order (the database reorders JSON keys). */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v, i) => same(v, b[i]));
  if (!isObj(a) || !isObj(b)) return false;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((k) => same(a[k], b[k]));
}

// Diary entries are matched by day, because each device creates its own id.
const idOf = (v: Obj) => String('content' in v && 'date' in v ? v.date : v.id);

/**
 * Three-way merge. `base` is what both sides had at the last sync,
 * `local` is this device and `remote` is the cloud copy.
 */
export function merge(base: unknown, local: unknown, remote: unknown, key = ''): unknown {
  if (same(local, remote)) return local;
  if (same(local, base)) return remote;
  if (same(remote, base)) return local;

  if (Array.isArray(local) && Array.isArray(remote)) {
    const old = Array.isArray(base) ? base : [];
    if ([...local, ...remote].every(isObj)) {
      const map = (list: unknown[]) => new Map((list as Obj[]).map((v) => [idOf(v), v]));
      const b = map(old);
      const l = map(local);
      const r = map(remote);
      return [...new Set([...l.keys(), ...r.keys()])].flatMap((id) => {
        const [bv, lv, rv] = [b.get(id), l.get(id), r.get(id)];
        if (lv && rv) {
          // When both changed the same item, the newer edit wins conflicts.
          const remoteNewer = String(rv.updatedAt ?? '') > String(lv.updatedAt ?? '');
          return [remoteNewer ? merge(bv, rv, lv) : merge(bv, lv, rv)];
        }
        const only = (lv ?? rv) as Obj;
        return bv && same(bv, only) ? [] : [only]; // deleted elsewhere, unless edited here
      });
    }
    // Plain lists such as habit completion dates
    return [...new Set([...local, ...remote])].filter(
      (v) => (local.includes(v) && remote.includes(v)) || !old.includes(v),
    );
  }

  if (isObj(local) && isObj(remote)) {
    const b = isObj(base) ? base : {};
    const out: Obj = {};
    for (const k of new Set([...Object.keys(local), ...Object.keys(remote)])) {
      out[k] = merge(b[k], local[k], remote[k], k);
    }
    return out;
  }

  // Never throw away diary writing: keep both versions.
  if ((key === 'content' || key === 'lessonOfTheDay') && typeof local === 'string' && typeof remote === 'string') {
    if (local.includes(remote)) return local;
    if (remote.includes(local)) return remote;
    return `${remote}\n\n${local}`;
  }
  // First sync has no history, so the cloud copy wins simple settings.
  return base === undefined ? remote : local;
}
