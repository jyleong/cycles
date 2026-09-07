import { addDays, compareIso } from './dates';
import type { FertileWindow } from './fertileWindow';
import type { IsoDate } from './types';

export type Phase = 'period' | 'follicular' | 'fertile' | 'luteal';

function inInclusiveRange(date: IsoDate, start: IsoDate, end: IsoDate): boolean {
  return compareIso(date, start) >= 0 && compareIso(date, end) <= 0;
}

export function phaseForDate(args: {
  date: IsoDate;
  cycleStart: IsoDate;
  periodLength: number; // Light+ count used as period phase length
  cycleLength: number; // complete or predicted
  fertile: FertileWindow;
}): Phase {
  const { date, cycleStart, periodLength, cycleLength, fertile } = args;
  const periodEnd = addDays(cycleStart, periodLength - 1);
  if (inInclusiveRange(date, cycleStart, periodEnd)) return 'period';
  // Fertile wins over follicular/luteal if overlap.
  if (inInclusiveRange(date, fertile.start, fertile.end)) return 'fertile';
  if (compareIso(date, periodEnd) > 0 && compareIso(date, fertile.start) < 0) {
    return 'follicular';
  }
  const nextCycleStart = addDays(cycleStart, cycleLength);
  if (compareIso(date, fertile.end) > 0 && compareIso(date, nextCycleStart) < 0) {
    return 'luteal';
  }
  throw new Error(`Date ${date} is outside cycle starting ${cycleStart}`);
}
