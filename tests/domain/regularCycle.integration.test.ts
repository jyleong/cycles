import { describe, it, expect } from 'vitest';
import {
  addDays,
  averages,
  buildCycles,
  fertileWindow,
  inferPeriods,
  predict,
} from '../../src/domain';
import { regularSixCyclesFlow } from '../fixtures/cycles';

describe('regular 28-day domain pipeline', () => {
  it('fixture → inferPeriods → buildCycles → averages → predict; fertile at +14', () => {
    const flow = regularSixCyclesFlow();
    const periods = inferPeriods(flow);
    const cycles = buildCycles(periods);
    const avg = averages(cycles);

    expect(avg.sampleSize).toBe(6);
    expect(avg.cycleLength).toBe(28);
    expect(avg.periodLength).toBe(5);

    const current = cycles[cycles.length - 1]!;
    expect(current.cycleLength).toBeNull();

    const lastPeriodStart = current.start;
    const prediction = predict({
      lastPeriodStart,
      averages: avg,
      defaults: { typicalCycleLength: 28, typicalPeriodLength: 5 },
    });

    expect(prediction.periodStart).toBe(addDays(lastPeriodStart, 28));
    expect(prediction.usedHistory).toBe(true);
    expect(prediction.cycleLengthUsed).toBe(28);
    expect(prediction.periodLengthUsed).toBe(5);

    // Locked offset: ovulationEstimate = addDays(cycleStart, cycleLength - 14)
    const window = fertileWindow(lastPeriodStart, prediction.cycleLengthUsed);
    expect(window.ovulationEstimate).toBe(addDays(lastPeriodStart, 14));
    expect(window.start).toBe(addDays(lastPeriodStart, 9));
    expect(window.end).toBe(addDays(lastPeriodStart, 15));
  });
});
