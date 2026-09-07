import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import { inferPeriods, type Flow } from '../../src/domain/inferPeriods';
import type { IsoDate } from '../../src/domain/types';

function flows(entries: Array<[string, Flow]>): Map<IsoDate, Flow> {
  return new Map(entries.map(([d, f]) => [parseIsoDate(d), f]));
}

describe('inferPeriods', () => {
  it('returns empty for no flow', () => {
    expect(inferPeriods(new Map())).toEqual([]);
  });

  it('spotting does not start a period', () => {
    expect(inferPeriods(flows([['2026-01-01', 'spotting']]))).toEqual([]);
  });

  it('single light day is a 1-day period', () => {
    expect(inferPeriods(flows([['2026-01-01', 'light']]))).toEqual([
      { start: '2026-01-01', end: '2026-01-01', length: 1 },
    ]);
  });

  it('contiguous light+ is one period; spotting after does not extend', () => {
    const p = inferPeriods(
      flows([
        ['2026-01-01', 'medium'],
        ['2026-01-02', 'light'],
        ['2026-01-03', 'spotting'],
      ]),
    );
    expect(p).toEqual([{ start: '2026-01-01', end: '2026-01-02', length: 2 }]);
  });

  it('a gap day of spotting splits two periods', () => {
    const p = inferPeriods(
      flows([
        ['2026-01-01', 'light'],
        ['2026-01-02', 'spotting'],
        ['2026-01-03', 'light'],
      ]),
    );
    expect(p).toHaveLength(2);
    expect(p[0]?.start).toBe('2026-01-01');
    expect(p[1]?.start).toBe('2026-01-03');
  });

  it('a missing day between light+ splits two periods', () => {
    const p = inferPeriods(
      flows([
        ['2026-01-01', 'heavy'],
        ['2026-01-03', 'heavy'],
      ]),
    );
    expect(p).toHaveLength(2);
  });

  it('counts only light+ days in length', () => {
    const p = inferPeriods(
      flows([
        ['2026-01-01', 'light'],
        ['2026-01-02', 'super_heavy'],
        ['2026-01-03', 'medium'],
      ]),
    );
    expect(p[0]?.length).toBe(3);
  });
});
