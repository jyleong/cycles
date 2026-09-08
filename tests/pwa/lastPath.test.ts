import { describe, it, expect } from 'vitest';
import {
  isRestorablePath,
  lastPathFromStorage,
  pathToStore,
} from '../../src/pwa/lastPath';

describe('isRestorablePath', () => {
  it('accepts the four app screens', () => {
    expect(isRestorablePath('/today')).toBe(true);
    expect(isRestorablePath('/calendar')).toBe(true);
    expect(isRestorablePath('/insights')).toBe(true);
    expect(isRestorablePath('/settings')).toBe(true);
  });

  it('keeps a Today date query', () => {
    expect(isRestorablePath('/today?date=2026-01-15')).toBe(true);
  });

  it('rejects root, onboarding, and lookalikes', () => {
    expect(isRestorablePath('/')).toBe(false);
    expect(isRestorablePath('/onboarding')).toBe(false);
    expect(isRestorablePath('/today/extra')).toBe(false);
    expect(isRestorablePath('/todayx')).toBe(false);
    expect(isRestorablePath('https://example.com/today')).toBe(false);
  });
});

describe('lastPathFromStorage', () => {
  it('falls back to /today when missing or invalid', () => {
    expect(lastPathFromStorage(null)).toBe('/today');
    expect(lastPathFromStorage('')).toBe('/today');
    expect(lastPathFromStorage('/onboarding')).toBe('/today');
    expect(lastPathFromStorage('/')).toBe('/today');
  });

  it('returns a stored app path including search', () => {
    expect(lastPathFromStorage('/calendar')).toBe('/calendar');
    expect(lastPathFromStorage('/today?date=2026-03-08')).toBe('/today?date=2026-03-08');
  });
});

describe('pathToStore', () => {
  it('joins pathname and search for app screens', () => {
    expect(pathToStore('/today', '')).toBe('/today');
    expect(pathToStore('/today', '?date=2026-01-15')).toBe('/today?date=2026-01-15');
    expect(pathToStore('/settings', '')).toBe('/settings');
  });

  it('skips root and onboarding', () => {
    expect(pathToStore('/', '')).toBeNull();
    expect(pathToStore('/onboarding', '')).toBeNull();
  });
});
