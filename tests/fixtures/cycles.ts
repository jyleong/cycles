import { addDays, parseIsoDate } from '../../src/domain/dates';
import type { Flow, IsoDate } from '../../src/domain/types';

/** Six complete 28-day cycles of 5 medium days, plus a current in-progress period. */
export function regularSixCyclesFlow(): Map<IsoDate, Flow> {
  const map = new Map<IsoDate, Flow>();
  const first = parseIsoDate('2025-01-01');
  // 7 period starts → 6 complete cycles + current in progress
  for (let i = 0; i < 7; i++) {
    const start = addDays(first, i * 28);
    for (let d = 0; d < 5; d++) {
      map.set(addDays(start, d), 'medium');
    }
  }
  return map;
}
