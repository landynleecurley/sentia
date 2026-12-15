import { useSyncExternalStore } from 'react';

// A tiny localStorage-backed store for useSyncExternalStore: the server (and the
// first client render) sees null, then React swaps in the stored value without
// a setState-in-effect round trip. An in-memory copy keeps writes visible even
// when storage is unavailable (private mode, quota).

const listeners = new Set<() => void>();
const memory = new Map<string, string | null>();

export function readStored(key: string): string | null {
  if (memory.has(key)) return memory.get(key) ?? null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: string | null): void {
  memory.set(key, value);
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: the in-memory copy still applies */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key) memory.delete(e.key);
    cb();
  };
  listeners.add(cb);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}

export function useStored(key: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => readStored(key),
    () => null,
  );
}
