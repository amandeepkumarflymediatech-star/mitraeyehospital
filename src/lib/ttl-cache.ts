interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

interface GlobalTtlStore {
  __mehTtlStore?: Map<string, CacheEntry<unknown>>;
}

const g = globalThis as unknown as GlobalTtlStore;
if (!g.__mehTtlStore) {
  g.__mehTtlStore = new Map<string, CacheEntry<unknown>>();
}

const store = g.__mehTtlStore;

export async function getOrSetTtl<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>
): Promise<T> {
  const now = Date.now();
  const existing = store.get(key);
  if (existing && existing.expiresAt > now) {
    return existing.value as T;
  }

  const value = await loader();
  store.set(key, { value, expiresAt: now + ttlMs });
  return value;
}

export function getSyncTtl<T>(key: string): T | undefined {
  const existing = store.get(key);
  if (existing && existing.expiresAt > Date.now()) {
    return existing.value as T;
  }
  return undefined;
}

export function setSyncTtl<T>(key: string, value: T, ttlMs: number): void {
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function invalidateTtlPrefix(prefix?: string): void {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const k of store.keys()) {
    if (k.startsWith(prefix)) {
      store.delete(k);
    }
  }
}
