import type { Cycle } from './types';

export type Averages = {
  cycleLength: number | null;
  periodLength: number | null;
  sampleSize: number;
  recentCycleLengths: number[];
};

export function averages(cycles: Cycle[], maxComplete = 6): Averages {
  const complete = cycles.filter(
    (c): c is Cycle & { cycleLength: number } => c.cycleLength !== null,
  );
  const recent = complete.slice(-maxComplete);
  if (recent.length === 0) {
    return {
      cycleLength: null,
      periodLength: null,
      sampleSize: 0,
      recentCycleLengths: [],
    };
  }

  const recentCycleLengths = recent.map((c) => c.cycleLength);
  const cycleLength =
    recentCycleLengths.reduce((sum, n) => sum + n, 0) / recent.length;
  const periodLength =
    recent.reduce((sum, c) => sum + c.periodLength, 0) / recent.length;

  return {
    cycleLength,
    periodLength,
    sampleSize: recent.length,
    recentCycleLengths,
  };
}
