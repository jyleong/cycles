import { diffDays } from './dates';
import type { Cycle, Period } from './types';

export type { Cycle };

export function buildCycles(periods: Period[]): Cycle[] {
  return periods.map((period, i) => {
    const next = periods[i + 1];
    if (!next) {
      return {
        start: period.start,
        periodLength: period.length,
        cycleLength: null,
        endExclusive: null,
      };
    }
    return {
      start: period.start,
      periodLength: period.length,
      cycleLength: diffDays(period.start, next.start),
      endExclusive: next.start,
    };
  });
}
