import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import { buildCycles } from '../../src/domain/buildCycles';

describe('buildCycles', () => {
  it('empty periods → empty cycles', () => {
    expect(buildCycles([])).toEqual([]);
  });

  it('one period is an in-progress cycle', () => {
    const c = buildCycles([
      { start: parseIsoDate('2026-01-01'), end: parseIsoDate('2026-01-05'), length: 5 },
    ]);
    expect(c).toEqual([
      {
        start: '2026-01-01',
        periodLength: 5,
        cycleLength: null,
        endExclusive: null,
      },
    ]);
  });

  it('two periods: first is complete length 28', () => {
    const c = buildCycles([
      { start: parseIsoDate('2026-01-01'), end: parseIsoDate('2026-01-05'), length: 5 },
      { start: parseIsoDate('2026-01-29'), end: parseIsoDate('2026-02-02'), length: 4 },
    ]);
    expect(c[0]?.cycleLength).toBe(28);
    expect(c[0]?.endExclusive).toBe('2026-01-29');
    expect(c[1]?.cycleLength).toBeNull();
  });
});
