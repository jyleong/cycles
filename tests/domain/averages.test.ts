import { describe, it, expect } from 'vitest';
import { addDays, parseIsoDate } from '../../src/domain/dates';
import { averages } from '../../src/domain/averages';
import type { Cycle } from '../../src/domain/buildCycles';

function complete(start: string, cycleLength: number, periodLength = 5): Cycle {
  return {
    start: parseIsoDate(start),
    periodLength,
    cycleLength,
    endExclusive: parseIsoDate('2099-01-01'),
  };
}

describe('averages', () => {
  it('ignores in-progress and empty', () => {
    expect(averages([{ start: parseIsoDate('2026-01-01'), periodLength: 5, cycleLength: null, endExclusive: null }])).toMatchObject({
      cycleLength: null,
      sampleSize: 0,
    });
  });

  it('uses at most last 6 complete cycles', () => {
    const cycles = [28, 28, 28, 28, 28, 28, 40].map((len, i) =>
      complete(addDays(parseIsoDate('2020-01-01'), i * 30), len),
    );
    // 7 complete; drop the oldest 28, remaining mean includes 40
    const a = averages(cycles);
    expect(a.sampleSize).toBe(6);
    expect(a.recentCycleLengths).toEqual([28, 28, 28, 28, 28, 40]);
    expect(a.cycleLength).toBeCloseTo((28 * 5 + 40) / 6);
  });
});
