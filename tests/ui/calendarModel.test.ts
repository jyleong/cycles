import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import type { Flow, IsoDate } from '../../src/domain/types';
import {
  calendarMarks,
  dayAriaLabel,
  dayVisual,
} from '../../src/ui/calendar/calendarModel';

function flowMap(entries: Array<[string, Flow]>): Map<IsoDate, Flow> {
  return new Map(entries.map(([date, flow]) => [parseIsoDate(date), flow]));
}

const janDefaults = {
  lastPeriodOnboarding: parseIsoDate('2026-01-01'),
  typicalCycleLength: 28,
  typicalPeriodLength: 5,
};

describe('calendarMarks', () => {
  it('predicts the next 5 days ~28 days after a 5-day Light+ bleed', () => {
    const flowByDate = flowMap([
      ['2026-01-01', 'medium'],
      ['2026-01-02', 'medium'],
      ['2026-01-03', 'light'],
      ['2026-01-04', 'light'],
      ['2026-01-05', 'light'],
    ]);
    const marks = calendarMarks({ flowByDate, ...janDefaults });
    expect(marks.lastPeriodStart).toBe('2026-01-01');
    expect(marks.prediction).toMatchObject({
      periodStart: '2026-01-29',
      periodEndInclusive: '2026-02-02',
      usedHistory: false,
    });
    expect([...marks.predictedDates]).toEqual([
      '2026-01-29',
      '2026-01-30',
      '2026-01-31',
      '2026-02-01',
      '2026-02-02',
    ]);
  });

  it('does not mark already-logged Light+ days as predicted', () => {
    const flowByDate = flowMap([
      ['2026-01-01', 'medium'],
      ['2026-01-29', 'light'],
    ]);
    const marks = calendarMarks({ flowByDate, ...janDefaults });
    expect(marks.lastPeriodStart).toBe('2026-01-29');
    expect(marks.predictedDates.has(parseIsoDate('2026-01-29'))).toBe(false);
    // Last start moved to Jan 29; prediction is 28 days later.
    expect(marks.prediction?.periodStart).toBe('2026-02-26');
  });

  it('keeps predicted days that only have spotting', () => {
    const flowByDate = flowMap([
      ['2026-01-01', 'medium'],
      ['2026-01-29', 'spotting'],
    ]);
    const marks = calendarMarks({ flowByDate, ...janDefaults });
    expect(marks.lastPeriodStart).toBe('2026-01-01');
    expect(marks.predictedDates.has(parseIsoDate('2026-01-29'))).toBe(true);
  });

  it('falls back to onboarding date when there is no Light+ run', () => {
    const marks = calendarMarks({
      flowByDate: flowMap([['2026-01-03', 'spotting']]),
      ...janDefaults,
    });
    expect(marks.lastPeriodStart).toBe('2026-01-01');
    expect(marks.prediction?.periodStart).toBe('2026-01-29');
  });

  it('returns no prediction when there is no last period start', () => {
    const marks = calendarMarks({
      flowByDate: new Map(),
      lastPeriodOnboarding: null,
      typicalCycleLength: 28,
      typicalPeriodLength: 5,
    });
    expect(marks.lastPeriodStart).toBeNull();
    expect(marks.prediction).toBeNull();
    expect(marks.predictedDates.size).toBe(0);
  });

  it('uses historical averages once two complete cycles exist', () => {
    const flowByDate = flowMap([
      ['2026-01-01', 'medium'],
      ['2026-01-31', 'medium'],
      ['2026-03-02', 'medium'],
    ]);
    const marks = calendarMarks({ flowByDate, ...janDefaults });
    expect(marks.lastPeriodStart).toBe('2026-03-02');
    expect(marks.prediction).toMatchObject({
      usedHistory: true,
      cycleLengthUsed: 30,
      periodLengthUsed: 1,
      periodStart: '2026-04-01',
      periodEndInclusive: '2026-04-01',
    });
  });
});

describe('dayVisual', () => {
  const flowByDate = flowMap([
    ['2026-01-01', 'medium'],
    ['2026-01-02', 'medium'],
    ['2026-01-03', 'light'],
    ['2026-01-04', 'light'],
    ['2026-01-05', 'spotting'],
    ['2026-01-29', 'spotting'],
  ]);
  const marks = calendarMarks({ flowByDate, ...janDefaults });

  it('fills Light+ as logged period, not predicted', () => {
    expect(dayVisual(parseIsoDate('2026-01-01'), flowByDate, marks)).toEqual({
      loggedPeriod: true,
      spotting: false,
      predicted: false,
      cycleDay: 1,
    });
  });

  it('marks spotting as a distinct smaller flag, including on predicted days', () => {
    expect(dayVisual(parseIsoDate('2026-01-05'), flowByDate, marks)).toEqual({
      loggedPeriod: false,
      spotting: true,
      predicted: false,
      cycleDay: 5,
    });
    expect(dayVisual(parseIsoDate('2026-01-29'), flowByDate, marks)).toEqual({
      loggedPeriod: false,
      spotting: true,
      predicted: true,
      cycleDay: 29,
    });
  });

  it('outlines predicted days with no Light+ log', () => {
    expect(dayVisual(parseIsoDate('2026-01-30'), flowByDate, marks)).toEqual({
      loggedPeriod: false,
      spotting: false,
      predicted: true,
      cycleDay: 30,
    });
  });

  it('omits cycle day before the last period start', () => {
    expect(
      dayVisual(parseIsoDate('2025-12-31'), flowByDate, marks).cycleDay,
    ).toBeNull();
  });
});

describe('dayAriaLabel', () => {
  it('names logged period, spotting, predicted, cycle day, and today without relying on color', () => {
    expect(
      dayAriaLabel({
        date: parseIsoDate('2026-01-01'),
        loggedPeriod: true,
        spotting: false,
        predicted: false,
        cycleDay: 1,
        isToday: false,
      }),
    ).toBe('1 January 2026, cycle day 1, logged period');

    expect(
      dayAriaLabel({
        date: parseIsoDate('2026-01-29'),
        loggedPeriod: false,
        spotting: true,
        predicted: true,
        cycleDay: 29,
        isToday: true,
      }),
    ).toBe('29 January 2026, today, cycle day 29, predicted period, spotting');
  });
});
