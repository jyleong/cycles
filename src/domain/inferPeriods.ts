import { compareIso, diffDays } from './dates';
import type { Flow, IsoDate, Period } from './types';

export type { Flow, Period };

export function isPeriodFlow(flow: Flow): boolean {
  return flow !== 'spotting';
}

export function inferPeriods(
  flowByDate: ReadonlyMap<IsoDate, Flow>,
): Period[] {
  const lightPlus = [...flowByDate.entries()]
    .filter(([, flow]) => isPeriodFlow(flow))
    .map(([date]) => date)
    .sort(compareIso);

  const periods: Period[] = [];
  let run: Period | null = null;
  for (const date of lightPlus) {
    if (run && diffDays(run.end, date) === 1) {
      run.end = date;
      run.length += 1;
    } else {
      if (run) periods.push(run);
      run = { start: date, end: date, length: 1 };
    }
  }
  if (run) periods.push(run);
  return periods;
}
