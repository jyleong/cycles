export const LAST_PATH_KEY = 'cycle-tracker.last-path';

const APP_SCREENS = new Set([
  '/app/today',
  '/app/calendar',
  '/app/insights',
  '/app/settings',
]);

export function legacyToAppHref(pathname: string, search: string): string {
  return `/app${pathname}${search}`;
}

export function isRestorablePath(path: string): boolean {
  const q = path.indexOf('?');
  const pathname = q === -1 ? path : path.slice(0, q);
  return APP_SCREENS.has(pathname);
}

export function lastPathFromStorage(raw: string | null): string {
  if (raw != null && isRestorablePath(raw)) return raw;
  return '/app/today';
}

export function pathToStore(pathname: string, search: string): string | null {
  const path = `${pathname}${search}`;
  return isRestorablePath(path) ? path : null;
}

export function readLastPath(): string {
  try {
    return lastPathFromStorage(sessionStorage.getItem(LAST_PATH_KEY));
  } catch {
    return '/app/today';
  }
}

export function writeLastPath(pathname: string, search: string): void {
  const path = pathToStore(pathname, search);
  if (path == null) return;
  try {
    sessionStorage.setItem(LAST_PATH_KEY, path);
  } catch {
    // private mode / quota
  }
}
