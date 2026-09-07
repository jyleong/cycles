import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { openAppDb } from '../storage/openAppDb';
import type { CycleRepo } from '../storage/repo';

const DbContext = createContext<CycleRepo | null>(null);

let opening: Promise<CycleRepo> | null = null;

function openOnce(): Promise<CycleRepo> {
  if (!opening) opening = openAppDb();
  return opening;
}

export function DbProvider({ children }: { children: ReactNode }) {
  const [repo, setRepo] = useState<CycleRepo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    openOnce()
      .then((next) => {
        if (!cancelled) setRepo(next);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not open local data.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <main className="page">
        <p role="alert">{error}</p>
      </main>
    );
  }

  if (!repo) {
    return (
      <main className="page">
        <p>Loading…</p>
      </main>
    );
  }

  return <DbContext.Provider value={repo}>{children}</DbContext.Provider>;
}

export function useDb(): CycleRepo {
  const repo = useContext(DbContext);
  if (!repo) {
    throw new Error('useDb must be used within DbProvider');
  }
  return repo;
}
