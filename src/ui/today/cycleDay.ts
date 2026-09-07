import { diffDays } from '../../domain/dates';
import { inferPeriods } from '../../domain/inferPeriods';
import type { Flow, IsoDate } from '../../domain/types';

export function lastPeriodStart(
  flowByDate: ReadonlyMap<IsoDate, Flow>,
  lastPeriodOnboarding: IsoDate | null,
): IsoDate | null {
  const periods = inferPeriods(flowByDate);
  const last = periods[periods.length - 1];
  return last?.start ?? lastPeriodOnboarding;
}

export function cycleDayNumber(
  start: IsoDate | null,
  selected: IsoDate,
): number | null {
  if (start == null) return null;
  return diffDays(start, selected) + 1;
}
