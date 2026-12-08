type Entry = { value: unknown; expires: number; pending?: Promise<unknown> };

const store = new Map<string, Entry>();

/**
 * In-memory TTL cache with request coalescing. Serves stale values while a
 * refresh runs so hot listings never wait on the database.
 */
export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expires > now) return hit.value as T;
  if (hit?.pending) return (hit.value ?? (await hit.pending)) as T;

  const pending = load()
    .then((value) => {
      store.set(key, { value, expires: Date.now() + ttlMs });
      return value;
    })
    .catch((e) => {
      if (hit) store.set(key, { value: hit.value, expires: Date.now() + 5_000 });
      else store.delete(key);
      throw e;
    });

  store.set(key, { value: hit?.value, expires: 0, pending });
  if (hit && hit.value !== undefined) return hit.value as T;
  return pending;
}

export function invalidateCache(prefix = "") {
  for (const k of store.keys()) if (k.startsWith(prefix)) store.delete(k);
}
