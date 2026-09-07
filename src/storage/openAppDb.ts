import initSqlJs from 'sql.js';
import wasmBrowserUrl from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { loadDbBytes, saveDbBytes } from './persist';
import { createRepo, type CycleRepo } from './repo';
import { applySchema } from './schema';

function locateFile(file: string): string {
  return file.endsWith('.wasm') ? wasmBrowserUrl : file;
}

const PERSIST_DEBOUNCE_MS = 200;

type ExportableDb = { export(): Uint8Array };

function persistRepo(db: ExportableDb, repo: CycleRepo): CycleRepo {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let dirty = false;

  const flush = (): void => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    if (!dirty) return;
    dirty = false;
    // sql.js export() is a WASM heap view; copy before the async IDB write.
    void saveDbBytes(db.export().slice());
  };

  const schedule = (): void => {
    dirty = true;
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(flush, PERSIST_DEBOUNCE_MS);
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush();
    });
  }

  return {
    ...repo,
    setMeta(patch) {
      repo.setMeta(patch);
      schedule();
    },
    upsertDay(log) {
      repo.upsertDay(log);
      schedule();
    },
    deleteDay(date) {
      repo.deleteDay(date);
      schedule();
    },
    upsertTag(tag) {
      repo.upsertTag(tag);
      schedule();
    },
    replaceAll(data) {
      repo.replaceAll(data);
      schedule();
    },
  };
}

export async function openAppDb(): Promise<CycleRepo> {
  const SQL = await initSqlJs({ locateFile });
  const bytes = await loadDbBytes();
  const hasBytes = bytes != null && bytes.byteLength > 0;
  const db = hasBytes ? new SQL.Database(bytes) : new SQL.Database();
  if (!hasBytes) {
    applySchema(db);
    await saveDbBytes(db.export().slice());
  }
  return persistRepo(db, createRepo(db));
}
