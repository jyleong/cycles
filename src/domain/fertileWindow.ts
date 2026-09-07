import { addDays } from './dates';
import type { IsoDate } from './types';

export type FertileWindow = {
  ovulationEstimate: IsoDate;
  start: IsoDate;
  end: IsoDate; // inclusive
};

// Calendar estimate, not observed ovulation.
// Spec: "Assume ovulation ≈ cycle_length - 14 days from cycle start"
// Locked as an offset, not 1-based cycle-day: ovulationEstimate = addDays(cycleStart, cycleLength - 14).
export function fertileWindow(cycleStart: IsoDate, cycleLength: number): FertileWindow {
  const ovulationEstimate = addDays(cycleStart, cycleLength - 14);
  return {
    ovulationEstimate,
    start: addDays(ovulationEstimate, -5),
    end: addDays(ovulationEstimate, 1),
  };
}
