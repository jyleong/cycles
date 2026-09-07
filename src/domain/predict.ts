import type { Averages } from './averages';
import { addDays } from './dates';
import type { IsoDate } from './types';

export type OnboardingDefaults = {
  typicalCycleLength: number; // default 28
  typicalPeriodLength: number; // default 5
};

export type Prediction = {
  periodStart: IsoDate;
  periodEndInclusive: IsoDate; // start + round(periodLength) - 1
  cycleLengthUsed: number;
  periodLengthUsed: number;
  usedHistory: boolean; // false when falling back to typical lengths
};

export function predict(args: {
  lastPeriodStart: IsoDate;
  averages: Averages;
  defaults: OnboardingDefaults;
}): Prediction {
  const { lastPeriodStart, averages, defaults } = args;
  const usedHistory = averages.sampleSize >= 2;
  const cycleLengthUsed = usedHistory
    ? Math.round(averages.cycleLength!)
    : defaults.typicalCycleLength;
  const periodLengthUsed = usedHistory
    ? Math.round(averages.periodLength!)
    : defaults.typicalPeriodLength;

  const periodStart = addDays(lastPeriodStart, cycleLengthUsed);
  const periodEndInclusive = addDays(periodStart, periodLengthUsed - 1);

  return {
    periodStart,
    periodEndInclusive,
    cycleLengthUsed,
    periodLengthUsed,
    usedHistory,
  };
}
