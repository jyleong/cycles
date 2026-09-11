import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { createCycleApp, type CycleApp } from '../app/createCycleApp';
import { openAppDb } from '../storage/openAppDb';

const AppContext = createContext<CycleApp | null>(null);

let opening: Promise<CycleApp> | null = null;

function openOnce(): Promise<CycleApp> {
  if (!opening) {
    opening = openAppDb().then((repo) => createCycleApp(repo));
  }
  return opening;
}

export function DbProvider({ children }: { children: ReactNode }) {
  const [app, setApp] = useState<CycleApp | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    openOnce()
      .then((next) => {
        if (!cancelled) setApp(next);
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
      <main className="min-h-dvh pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]">
        <p role="alert">{error}</p>
      </main>
    );
  }

  if (!app) {
    return (
      <main className="min-h-dvh pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]">
        <p>Loading…</p>
      </main>
    );
  }

  return <AppContext.Provider value={app}>{children}</AppContext.Provider>;
}

export function useApp(): CycleApp {
  const app = useContext(AppContext);
  if (!app) {
    throw new Error('useApp must be used within DbProvider');
  }
  return app;
}
