import { describe, it, expect } from 'vitest';
import { addDays, parseIsoDate } from '../../src/domain/dates';
import { averages } from '../../src/domain/averages';
import { buildCycles } from '../../src/domain/buildCycles';
import { fertileWindow } from '../../src/domain/fertileWindow';
import { inferPeriods } from '../../src/domain/inferPeriods';
import { buildInsights } from '../../src/domain/insights';
import { predict } from '../../src/domain/predict';
import type { Cycle, DayLog, Flow, IsoDate } from '../../src/domain/types';
import { regularSixCyclesFlow } from '../fixtures/cycles';

function day(overrides: Partial<DayLog> & Pick<DayLog, 'date'>): DayLog {
  return {
    flow: null,
    mucus: null,
    mucusSensation: null,
    intercourse: null,
    intercourseProtection: null,
    symptoms: [],
    tags: [],
    note: '',
    updatedAt: '2025-07-05T12:00:00.000Z',
    ...overrides,
  };
}

function cyclesFromFlow(flow: Map<IsoDate, Flow>): Cycle[] {
  return buildCycles(inferPeriods(flow));
}

describe('buildInsights', () => {
  it('flags intercourse on an egg-white day inside the estimated fertile window; averages match last-6', () => {
    const flow = regularSixCyclesFlow();
    const cycles = cyclesFromFlow(flow);
    const avg = averages(cycles);
    expect(avg.sampleSize).toBe(6);
    expect(avg.cycleLength).toBe(28);
    expect(avg.periodLength).toBe(5);
    expect(avg.recentCycleLengths).toEqual([28, 28, 28, 28, 28, 28]);

    const current = cycles[cycles.length - 1]!;
    expect(current.cycleLength).toBeNull();
    const currentCycleStart = current.start;
    const prediction = predict({
      lastPeriodStart: currentCycleStart,
      averages: avg,
      defaults: { typicalCycleLength: 28, typicalPeriodLength: 5 },
    });
    const currentCycleLength = prediction.cycleLengthUsed;
    expect(currentCycleLength).toBe(28);

    const window = fertileWindow(currentCycleStart, currentCycleLength);
    // Mid-window day: ovulation−4 for a 28-day cycle from 2025-06-18 → 2025-06-28
    const fertileEggWhiteDay = addDays(window.ovulationEstimate, -4);
    expect(compareInWindow(fertileEggWhiteDay, window.start, window.end)).toBe(true);

    const today = addDays(currentCycleStart, 17); // cycle day 18
    const periodSymptomDay = currentCycleStart;
    const follicularSymptomDay = addDays(currentCycleStart, 7);
    const outsideHistory = parseIsoDate('2020-01-01');

    const days: DayLog[] = [
      day({
        date: periodSymptomDay,
        flow: 'medium',
        symptoms: [{ id: 'cramps', intensity: 'mild' }],
      }),
      day({
        date: follicularSymptomDay,
        symptoms: [{ id: 'headache', intensity: 'mild' }, { id: 'cramps', intensity: 'moderate' }],
      }),
      day({
        date: fertileEggWhiteDay,
        mucus: 'egg_white',
        intercourse: 1,
        intercourseProtection: 'none',
        symptoms: [{ id: 'bloating' }],
      }),
      day({
        date: addDays(fertileEggWhiteDay, 1),
        mucus: 'watery',
        intercourse: 2,
      }),
      day({
        date: outsideHistory,
        symptoms: [{ id: 'anxious' }],
      }),
    ];

    const insights = buildInsights({
      today,
      cycles,
      averages: avg,
      prediction,
      days,
      currentCycleStart,
      currentCycleLength,
    });

    expect(insights.averageCycleLength).toBe(28);
    expect(insights.averagePeriodLength).toBe(5);
    expect(insights.lastSixCycleLengths).toEqual([28, 28, 28, 28, 28, 28]);
    expect(insights.currentCycleDay).toBe(18);
    expect(insights.daysUntilPredictedPeriod).toBe(
      // today → predicted next period start
      28 - 17,
    );
    expect(insights.eggWhiteDaysThisCycle).toEqual([fertileEggWhiteDay]);
    expect(insights.intercourseDaysThisCycle).toEqual([
      fertileEggWhiteDay,
      addDays(fertileEggWhiteDay, 1),
    ]);
    expect(insights.intercourseInEstimatedFertileWindow).toBe(true);
    expect(insights.intercourseOnEggWhiteDays).toEqual([fertileEggWhiteDay]);

    expect(insights.symptomFrequencyByPhase).toEqual(
      expect.arrayContaining([
        { phase: 'period', id: 'cramps', count: 1 },
        { phase: 'follicular', id: 'headache', count: 1 },
        { phase: 'follicular', id: 'cramps', count: 1 },
        { phase: 'fertile', id: 'bloating', count: 1 },
      ]),
    );
    expect(insights.symptomFrequencyByPhase).toHaveLength(4);
    expect(insights.symptomFrequencyByPhase.some((s) => s.id === 'anxious')).toBe(false);
  });

  it('returns nulls and empty lists when there is no current cycle or prediction', () => {
    const insights = buildInsights({
      today: parseIsoDate('2026-03-01'),
      cycles: [],
      averages: {
        cycleLength: null,
        periodLength: null,
        sampleSize: 0,
        recentCycleLengths: [],
      },
      prediction: null,
      days: [
        day({
          date: parseIsoDate('2026-03-01'),
          mucus: 'egg_white',
          intercourse: 1,
          symptoms: [{ id: 'cramps' }],
        }),
      ],
      currentCycleStart: null,
      currentCycleLength: null,
    });

    expect(insights.averageCycleLength).toBeNull();
    expect(insights.averagePeriodLength).toBeNull();
    expect(insights.lastSixCycleLengths).toEqual([]);
    expect(insights.currentCycleDay).toBeNull();
    expect(insights.daysUntilPredictedPeriod).toBeNull();
    expect(insights.eggWhiteDaysThisCycle).toEqual([]);
    expect(insights.intercourseDaysThisCycle).toEqual([]);
    expect(insights.intercourseInEstimatedFertileWindow).toBe(false);
    expect(insights.intercourseOnEggWhiteDays).toEqual([]);
    expect(insights.symptomFrequencyByPhase).toEqual([]);
  });

  it('daysUntilPredictedPeriod is negative when overdue', () => {
    const start = parseIsoDate('2026-01-01');
    const cycles: Cycle[] = [
      {
        start,
        periodLength: 5,
        cycleLength: null,
        endExclusive: null,
      },
    ];
    const avg = averages(cycles);
    const prediction = predict({
      lastPeriodStart: start,
      averages: avg,
      defaults: { typicalCycleLength: 28, typicalPeriodLength: 5 },
    });
    // Predicted start = Jan 29; today = Feb 1 → overdue by 3
    const today = parseIsoDate('2026-02-01');
    const insights = buildInsights({
      today,
      cycles,
      averages: avg,
      prediction,
      days: [],
      currentCycleStart: start,
      currentCycleLength: prediction.cycleLengthUsed,
    });
    expect(insights.daysUntilPredictedPeriod).toBe(-3);
    expect(insights.currentCycleDay).toBe(32);
  });
});

function compareInWindow(date: IsoDate, start: IsoDate, end: IsoDate): boolean {
  return date >= start && date <= end;
}
