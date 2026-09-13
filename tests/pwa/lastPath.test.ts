import { describe, it, expect } from 'vitest';
import {
  isRestorablePath,
  lastPathFromStorage,
  legacyToAppHref,
  pathToStore,
} from '../../src/pwa/lastPath';

describe('legacyToAppHref', () => {
  it('keeps the Today date query on the /app prefix', () => {
    expect(legacyToAppHref('/today', '?date=2026-01-15')).toBe(
      '/app/today?date=2026-01-15',
    );
  });

  it('prefixes other legacy screens without inventing a query', () => {
    expect(legacyToAppHref('/calendar', '')).toBe('/app/calendar');
    expect(legacyToAppHref('/onboarding', '')).toBe('/app/onboarding');
  });
});

describe('isRestorablePath', () => {
  it('accepts the four app screens', () => {
    expect(isRestorablePath('/app/today')).toBe(true);
    expect(isRestorablePath('/app/calendar')).toBe(true);
    expect(isRestorablePath('/app/insights')).toBe(true);
    expect(isRestorablePath('/app/settings')).toBe(true);
  });

  it('keeps a Today date query', () => {
    expect(isRestorablePath('/app/today?date=2026-01-15')).toBe(true);
  });

  it('rejects root, privacy, onboarding, and lookalikes', () => {
    expect(isRestorablePath('/')).toBe(false);
    expect(isRestorablePath('/privacy')).toBe(false);
    expect(isRestorablePath('/onboarding')).toBe(false);
    expect(isRestorablePath('/app/onboarding')).toBe(false);
    expect(isRestorablePath('/today')).toBe(false);
    expect(isRestorablePath('/app/today/extra')).toBe(false);
    expect(isRestorablePath('/app/todayx')).toBe(false);
    expect(isRestorablePath('https://example.com/app/today')).toBe(false);
  });
});

describe('lastPathFromStorage', () => {
  it('falls back to /app/today when missing or invalid', () => {
    expect(lastPathFromStorage(null)).toBe('/app/today');
    expect(lastPathFromStorage('')).toBe('/app/today');
    expect(lastPathFromStorage('/onboarding')).toBe('/app/today');
    expect(lastPathFromStorage('/app/onboarding')).toBe('/app/today');
    expect(lastPathFromStorage('/')).toBe('/app/today');
    expect(lastPathFromStorage('/privacy')).toBe('/app/today');
    expect(lastPathFromStorage('/today')).toBe('/app/today');
  });

  it('returns a stored app path including search', () => {
    expect(lastPathFromStorage('/app/calendar')).toBe('/app/calendar');
    expect(lastPathFromStorage('/app/today?date=2026-03-08')).toBe(
      '/app/today?date=2026-03-08',
    );
  });
});

describe('pathToStore', () => {
  it('joins pathname and search for app screens', () => {
    expect(pathToStore('/app/today', '')).toBe('/app/today');
    expect(pathToStore('/app/today', '?date=2026-01-15')).toBe(
      '/app/today?date=2026-01-15',
    );
    expect(pathToStore('/app/settings', '')).toBe('/app/settings');
  });

  it('skips root, privacy, and onboarding', () => {
    expect(pathToStore('/', '')).toBeNull();
    expect(pathToStore('/privacy', '')).toBeNull();
    expect(pathToStore('/onboarding', '')).toBeNull();
    expect(pathToStore('/app/onboarding', '')).toBeNull();
  });
});
