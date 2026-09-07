import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import { predict } from '../../src/domain/predict';

const defaults = { typicalCycleLength: 28, typicalPeriodLength: 5 };

describe('predict', () => {
  it('falls back to defaults with <2 complete cycles', () => {
    const p = predict({
      lastPeriodStart: parseIsoDate('2026-01-01'),
      averages: { cycleLength: 30, periodLength: 4, sampleSize: 1, recentCycleLengths: [30] },
      defaults,
    });
    expect(p.periodStart).toBe('2026-01-29');
    expect(p.usedHistory).toBe(false);
    expect(p.periodEndInclusive).toBe('2026-02-02');
  });

  it('uses rounded historical average with 2+ cycles', () => {
    const p = predict({
      lastPeriodStart: parseIsoDate('2026-01-01'),
      averages: { cycleLength: 29.4, periodLength: 4.6, sampleSize: 2, recentCycleLengths: [28, 30.8] },
      defaults,
    });
    expect(p.cycleLengthUsed).toBe(29);
    expect(p.periodStart).toBe('2026-01-30');
    expect(p.periodLengthUsed).toBe(5);
    expect(p.usedHistory).toBe(true);
  });
});
