import { describe, it, expect } from 'vitest';
import { parseIsoDate, addDays, diffDays, todayLocal } from '../../src/domain/dates';

describe('dates', () => {
  it('parses YYYY-MM-DD', () => {
    expect(parseIsoDate('2026-03-08')).toBe('2026-03-08');
  });

  it('rejects non-dates', () => {
    expect(() => parseIsoDate('2026-3-8')).toThrow();
    expect(() => parseIsoDate('2026-03-08T00:00:00Z')).toThrow();
  });

  it('adds days across month and DST spring-forward', () => {
    // US DST 2026-03-08; civil dates must not skip or duplicate
    expect(addDays(parseIsoDate('2026-03-07'), 1)).toBe('2026-03-08');
    expect(addDays(parseIsoDate('2026-03-08'), 1)).toBe('2026-03-09');
    expect(diffDays(parseIsoDate('2026-03-07'), parseIsoDate('2026-03-09'))).toBe(2);
  });

  it('todayLocal uses local Y-M-D not UTC', () => {
    const now = new Date(2026, 0, 1, 0, 30, 0); // local Jan 1 00:30
    expect(todayLocal(now)).toBe('2026-01-01');
  });
});
