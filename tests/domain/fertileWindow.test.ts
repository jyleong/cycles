import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import { fertileWindow } from '../../src/domain/fertileWindow';

describe('fertileWindow', () => {
  it('28-day cycle: ovulation offset 14, window ovulation−5 .. ovulation+1 inclusive', () => {
    const w = fertileWindow(parseIsoDate('2026-01-01'), 28);
    expect(w.ovulationEstimate).toBe('2026-01-15');
    expect(w.start).toBe('2026-01-10');
    expect(w.end).toBe('2026-01-16');
  });

  it('returns a range object, never a single timestamp', () => {
    const w = fertileWindow(parseIsoDate('2026-01-01'), 28);
    expect(w).toEqual({
      ovulationEstimate: '2026-01-15',
      start: '2026-01-10',
      end: '2026-01-16',
    });
    expect(w.start).not.toBe(w.end);
    expect(typeof w).toBe('object');
    expect(Array.isArray(w)).toBe(false);
  });
});
