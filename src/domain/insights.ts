import type { Averages } from './averages';
import { addDays, compareIso, diffDays } from './dates';
import { fertileWindow } from './fertileWindow';
import { phaseForDate, type Phase } from './phaseForDate';
import type { Prediction } from './predict';
import type { Cycle, DayLog, IsoDate } from './types';

export type CycleInsights = {
  averageCycleLength: number | null;
  averagePeriodLength: number | null;
  lastSixCycleLengths: number[];
  currentCycleDay: number | null;
  daysUntilPredictedPeriod: number | null; // negative if overdue
  symptomFrequencyByPhase: Array<{ phase: Phase; id: string; count: number }>;
  eggWhiteDaysThisCycle: IsoDate[];
  intercourseDaysThisCycle: IsoDate[];
  intercourseInEstimatedFertileWindow: boolean;
  intercourseOnEggWhiteDays: IsoDate[];
};

const PHASE_ORDER: Phase[] = ['period', 'follicular', 'fertile', 'luteal'];

function inThisCycle(
  date: IsoDate,
  currentCycleStart: IsoDate,
  currentCycleLength: number,
): boolean {
  const endExclusive = addDays(currentCycleStart, currentCycleLength);
  return compareIso(date, currentCycleStart) >= 0 && compareIso(date, endExclusive) < 0;
}

function cycleLengthFor(
  cycle: Cycle,
  currentCycleStart: IsoDate | null,
  currentCycleLength: number | null,
): number | null {
  if (cycle.cycleLength != null) return cycle.cycleLength;
  if (
    currentCycleStart != null &&
    currentCycleLength != null &&
    cycle.start === currentCycleStart
  ) {
    return currentCycleLength;
  }
  return null;
}

function findCycleForDate(
  date: IsoDate,
  cycles: Cycle[],
  currentCycleStart: IsoDate | null,
  currentCycleLength: number | null,
): { cycle: Cycle; length: number } | null {
  for (const cycle of cycles) {
    const length = cycleLengthFor(cycle, currentCycleStart, currentCycleLength);
    if (length == null) continue;
    const endExclusive = addDays(cycle.start, length);
    if (compareIso(date, cycle.start) >= 0 && compareIso(date, endExclusive) < 0) {
      return { cycle, length };
    }
  }
  return null;
}

export function buildInsights(args: {
  today: IsoDate;
  cycles: Cycle[];
  averages: Averages;
  prediction: Prediction | null;
  days: DayLog[];
  currentCycleStart: IsoDate | null;
  currentCycleLength: number | null;
}): CycleInsights {
  const {
    today,
    cycles,
    averages,
    prediction,
    days,
    currentCycleStart,
    currentCycleLength,
  } = args;

  const currentCycleDay =
    currentCycleStart == null ? null : diffDays(currentCycleStart, today) + 1;
  const daysUntilPredictedPeriod =
    prediction == null ? null : diffDays(today, prediction.periodStart);

  const eggWhiteDaysThisCycle: IsoDate[] = [];
  const intercourseDaysThisCycle: IsoDate[] = [];
  const intercourseOnEggWhiteDays: IsoDate[] = [];
  let intercourseInEstimatedFertileWindow = false;

  if (currentCycleStart != null && currentCycleLength != null) {
    const window = fertileWindow(currentCycleStart, currentCycleLength);
    for (const log of days) {
      if (!inThisCycle(log.date, currentCycleStart, currentCycleLength)) continue;
      const isEggWhite = log.mucus === 'egg_white';
      const hasIntercourse = log.intercourse != null;
      if (isEggWhite) eggWhiteDaysThisCycle.push(log.date);
      if (hasIntercourse) {
        intercourseDaysThisCycle.push(log.date);
        if (
          compareIso(log.date, window.start) >= 0 &&
          compareIso(log.date, window.end) <= 0
        ) {
          intercourseInEstimatedFertileWindow = true;
        }
      }
      if (isEggWhite && hasIntercourse) {
        intercourseOnEggWhiteDays.push(log.date);
      }
    }
    eggWhiteDaysThisCycle.sort(compareIso);
    intercourseDaysThisCycle.sort(compareIso);
    intercourseOnEggWhiteDays.sort(compareIso);
  }

  const freq = new Map<string, { phase: Phase; id: string; count: number }>();
  for (const log of days) {
    if (log.symptoms.length === 0) continue;
    const match = findCycleForDate(
      log.date,
      cycles,
      currentCycleStart,
      currentCycleLength,
    );
    if (match == null) continue;
    const fertile = fertileWindow(match.cycle.start, match.length);
    let phase: Phase;
    try {
      phase = phaseForDate({
        date: log.date,
        cycleStart: match.cycle.start,
        periodLength: match.cycle.periodLength,
        cycleLength: match.length,
        fertile,
      });
    } catch {
      continue;
    }
    for (const symptom of log.symptoms) {
      const key = `${phase}\0${symptom.id}`;
      const existing = freq.get(key);
      if (existing) existing.count += 1;
      else freq.set(key, { phase, id: symptom.id, count: 1 });
    }
  }

  const symptomFrequencyByPhase = [...freq.values()].sort((a, b) => {
    const phaseCmp = PHASE_ORDER.indexOf(a.phase) - PHASE_ORDER.indexOf(b.phase);
    if (phaseCmp !== 0) return phaseCmp;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });

  return {
    averageCycleLength: averages.cycleLength,
    averagePeriodLength: averages.periodLength,
    lastSixCycleLengths: [...averages.recentCycleLengths],
    currentCycleDay,
    daysUntilPredictedPeriod,
    symptomFrequencyByPhase,
    eggWhiteDaysThisCycle,
    intercourseDaysThisCycle,
    intercourseInEstimatedFertileWindow,
    intercourseOnEggWhiteDays,
  };
}
