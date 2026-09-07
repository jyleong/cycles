import { get, set } from 'idb-keyval';

const SQLITE_IDB_KEY = 'cycle-tracker.sqlite';

function indexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function asBytes(value: unknown): Uint8Array | null {
  if (value instanceof Uint8Array) return value.byteLength > 0 ? value : null;
  if (value instanceof ArrayBuffer) {
    return value.byteLength > 0 ? new Uint8Array(value) : null;
  }
  return null;
}

/** No-ops in Node/Vitest where IndexedDB is missing. */
export async function loadDbBytes(): Promise<Uint8Array | null> {
  if (!indexedDbAvailable()) return null;
  return asBytes(await get(SQLITE_IDB_KEY));
}

export async function saveDbBytes(bytes: Uint8Array): Promise<void> {
  if (!indexedDbAvailable()) return;
  await set(SQLITE_IDB_KEY, bytes.slice());
}
