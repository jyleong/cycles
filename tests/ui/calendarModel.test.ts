import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import type { DayLog, Flow, IsoDate } from '../../src/domain/types';
import {
  calendarMarks,
  dayAriaLabel,
  dayHasOtherData,
  dayVisual,
  inclusiveDateSet,
  intercourseDatesFromDays,
  mucusByDateFromDays,
  mucusMarkFor,
  otherDataDatesFromDays,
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
    expect(marks.fertileDates.size).toBe(0);
    expect(marks.ovulationEstimateDates.size).toBe(0);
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

  it('marks estimated fertile windows for current and next cycle (28-day offset 14)', () => {
    const flowByDate = flowMap([
      ['2026-01-01', 'medium'],
      ['2026-01-02', 'medium'],
      ['2026-01-03', 'light'],
      ['2026-01-04', 'light'],
      ['2026-01-05', 'light'],
    ]);
    const marks = calendarMarks({ flowByDate, ...janDefaults });
    expect(marks.prediction?.cycleLengthUsed).toBe(28);
    // Current: start Jan 1 → ovulation Jan 15 → window Jan 10–16
    expect([...marks.fertileDates].sort()).toEqual([
      '2026-01-10',
      '2026-01-11',
      '2026-01-12',
      '2026-01-13',
      '2026-01-14',
      '2026-01-15',
      '2026-01-16',
      // Next: predicted start Jan 29 → ovulation Feb 12 → window Feb 7–13
      '2026-02-07',
      '2026-02-08',
      '2026-02-09',
      '2026-02-10',
      '2026-02-11',
      '2026-02-12',
      '2026-02-13',
    ]);
    expect([...marks.ovulationEstimateDates].sort()).toEqual([
      '2026-01-15',
      '2026-02-12',
    ]);
  });
});

describe('inclusiveDateSet', () => {
  it('builds an inclusive civil-date set from start through end', () => {
    expect([
      ...inclusiveDateSet(parseIsoDate('2026-01-10'), parseIsoDate('2026-01-16')),
    ]).toEqual([
      '2026-01-10',
      '2026-01-11',
      '2026-01-12',
      '2026-01-13',
      '2026-01-14',
      '2026-01-15',
      '2026-01-16',
    ]);
  });

  it('returns a single day when start equals end', () => {
    expect([
      ...inclusiveDateSet(parseIsoDate('2026-01-15'), parseIsoDate('2026-01-15')),
    ]).toEqual(['2026-01-15']);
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
      fertile: false,
      ovulationEstimate: false,
      cycleDay: 1,
      mucusMark: null,
      intercourse: false,
      otherData: false,
    });
  });

  it('marks spotting as a distinct smaller flag, including on predicted days', () => {
    expect(dayVisual(parseIsoDate('2026-01-05'), flowByDate, marks)).toEqual({
      loggedPeriod: false,
      spotting: true,
      predicted: false,
      fertile: false,
      ovulationEstimate: false,
      cycleDay: 5,
      mucusMark: null,
      intercourse: false,
      otherData: false,
    });
    expect(dayVisual(parseIsoDate('2026-01-29'), flowByDate, marks)).toEqual({
      loggedPeriod: false,
      spotting: true,
      predicted: true,
      fertile: false,
      ovulationEstimate: false,
      cycleDay: 29,
      mucusMark: null,
      intercourse: false,
      otherData: false,
    });
  });

  it('outlines predicted days with no Light+ log', () => {
    expect(dayVisual(parseIsoDate('2026-01-30'), flowByDate, marks)).toEqual({
      loggedPeriod: false,
      spotting: false,
      predicted: true,
      fertile: false,
      ovulationEstimate: false,
      cycleDay: 30,
      mucusMark: null,
      intercourse: false,
      otherData: false,
    });
  });

  it('marks estimated fertile days and the ovulationEstimate day', () => {
    expect(dayVisual(parseIsoDate('2026-01-10'), flowByDate, marks)).toMatchObject({
      fertile: true,
      ovulationEstimate: false,
      predicted: false,
    });
    expect(dayVisual(parseIsoDate('2026-01-15'), flowByDate, marks)).toMatchObject({
      fertile: true,
      ovulationEstimate: true,
    });
    expect(dayVisual(parseIsoDate('2026-01-16'), flowByDate, marks)).toMatchObject({
      fertile: true,
      ovulationEstimate: false,
    });
    expect(dayVisual(parseIsoDate('2026-01-17'), flowByDate, marks)).toMatchObject({
      fertile: false,
      ovulationEstimate: false,
    });
  });

  it('omits cycle day before the last period start', () => {
    expect(
      dayVisual(parseIsoDate('2025-12-31'), flowByDate, marks).cycleDay,
    ).toBeNull();
  });

  it('marks any non-null mucus weakly and egg_white strongly', () => {
    const mucusByDate = new Map([
      [parseIsoDate('2026-01-05'), 'none' as const],
      [parseIsoDate('2026-01-06'), 'creamy' as const],
      [parseIsoDate('2026-01-07'), 'egg_white' as const],
    ]);
    expect(
      dayVisual(parseIsoDate('2026-01-05'), flowByDate, marks, mucusByDate)
        .mucusMark,
    ).toBe('weak');
    expect(
      dayVisual(parseIsoDate('2026-01-06'), flowByDate, marks, mucusByDate)
        .mucusMark,
    ).toBe('weak');
    expect(
      dayVisual(parseIsoDate('2026-01-07'), flowByDate, marks, mucusByDate)
        .mucusMark,
    ).toBe('strong');
    expect(
      dayVisual(parseIsoDate('2026-01-08'), flowByDate, marks, mucusByDate)
        .mucusMark,
    ).toBeNull();
  });

  it('marks days with logged intercourse independently of mucus', () => {
    const intercourseDates = new Set([parseIsoDate('2026-01-06')]);
    expect(
      dayVisual(
        parseIsoDate('2026-01-06'),
        flowByDate,
        marks,
        new Map(),
        intercourseDates,
      ),
    ).toMatchObject({ intercourse: true, mucusMark: null, otherData: false });
    expect(
      dayVisual(
        parseIsoDate('2026-01-07'),
        flowByDate,
        marks,
        new Map(),
        intercourseDates,
      ).intercourse,
    ).toBe(false);
  });

  it('marks days with other data independently of mucus and intercourse', () => {
    const otherDataDates = new Set([parseIsoDate('2026-01-06')]);
    expect(
      dayVisual(
        parseIsoDate('2026-01-06'),
        flowByDate,
        marks,
        new Map(),
        new Set(),
        otherDataDates,
      ),
    ).toMatchObject({
      otherData: true,
      mucusMark: null,
      intercourse: false,
    });
    expect(
      dayVisual(
        parseIsoDate('2026-01-07'),
        flowByDate,
        marks,
        new Map(),
        new Set(),
        otherDataDates,
      ).otherData,
    ).toBe(false);
  });
});

describe('mucus helpers', () => {
  it('mucusMarkFor treats none as weak and egg_white as strong', () => {
    expect(mucusMarkFor(null)).toBeNull();
    expect(mucusMarkFor('none')).toBe('weak');
    expect(mucusMarkFor('sticky')).toBe('weak');
    expect(mucusMarkFor('egg_white')).toBe('strong');
  });

  it('mucusByDateFromDays skips null mucus rows', () => {
    const days: DayLog[] = [
      {
        date: parseIsoDate('2026-01-01'),
        flow: null,
        mucus: null,
        mucusSensation: null,
        intercourse: null,
        intercourseProtection: null,
        symptoms: [],
        tags: [],
        note: '',
        updatedAt: 't',
      },
      {
        date: parseIsoDate('2026-01-02'),
        flow: null,
        mucus: 'none',
        mucusSensation: null,
        intercourse: null,
        intercourseProtection: null,
        symptoms: [],
        tags: [],
        note: '',
        updatedAt: 't',
      },
    ];
    expect([...mucusByDateFromDays(days).entries()]).toEqual([
      ['2026-01-02', 'none'],
    ]);
  });
});

describe('intercourse helpers', () => {
  it('intercourseDatesFromDays includes 1 and 2, skips null', () => {
    const days: DayLog[] = [
      {
        date: parseIsoDate('2026-01-01'),
        flow: null,
        mucus: null,
        mucusSensation: null,
        intercourse: null,
        intercourseProtection: null,
        symptoms: [],
        tags: [],
        note: '',
        updatedAt: 't',
      },
      {
        date: parseIsoDate('2026-01-02'),
        flow: null,
        mucus: null,
        mucusSensation: null,
        intercourse: 1,
        intercourseProtection: 'none',
        symptoms: [],
        tags: [],
        note: '',
        updatedAt: 't',
      },
      {
        date: parseIsoDate('2026-01-03'),
        flow: null,
        mucus: null,
        mucusSensation: null,
        intercourse: 2,
        intercourseProtection: 'condom',
        symptoms: [],
        tags: [],
        note: '',
        updatedAt: 't',
      },
    ];
    expect([...intercourseDatesFromDays(days)].sort()).toEqual([
      '2026-01-02',
      '2026-01-03',
    ]);
  });
});

describe('other data helpers', () => {
  it('dayHasOtherData is true for note, tags, or symptoms', () => {
    expect(
      dayHasOtherData({ note: '', tags: [], symptoms: [] }),
    ).toBe(false);
    expect(
      dayHasOtherData({ note: '  ', tags: [], symptoms: [] }),
    ).toBe(false);
    expect(
      dayHasOtherData({ note: 'hi', tags: [], symptoms: [] }),
    ).toBe(true);
    expect(
      dayHasOtherData({ note: '', tags: ['Travel'], symptoms: [] }),
    ).toBe(true);
    expect(
      dayHasOtherData({
        note: '',
        tags: [],
        symptoms: [{ id: 'cramps', intensity: 'mild' }],
      }),
    ).toBe(true);
  });

  it('otherDataDatesFromDays includes note/tags/symptoms independently of flow', () => {
    const days: DayLog[] = [
      {
        date: parseIsoDate('2026-01-01'),
        flow: 'medium',
        mucus: null,
        mucusSensation: null,
        intercourse: null,
        intercourseProtection: null,
        symptoms: [],
        tags: [],
        note: '',
        updatedAt: 't',
      },
      {
        date: parseIsoDate('2026-01-02'),
        flow: null,
        mucus: 'creamy',
        mucusSensation: null,
        intercourse: 1,
        intercourseProtection: 'none',
        symptoms: [],
        tags: [],
        note: 'note only',
        updatedAt: 't',
      },
      {
        date: parseIsoDate('2026-01-03'),
        flow: null,
        mucus: null,
        mucusSensation: null,
        intercourse: null,
        intercourseProtection: null,
        symptoms: [{ id: 'happy' }],
        tags: ['Work'],
        note: '',
        updatedAt: 't',
      },
    ];
    expect([...otherDataDatesFromDays(days)].sort()).toEqual([
      '2026-01-02',
      '2026-01-03',
    ]);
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

  it('names weak and strong mucus marks in the accessible label', () => {
    expect(
      dayAriaLabel({
        date: parseIsoDate('2026-01-06'),
        loggedPeriod: false,
        spotting: false,
        predicted: false,
        cycleDay: 6,
        isToday: false,
        mucusMark: 'weak',
      }),
    ).toBe('6 January 2026, cycle day 6, cervical mucus');

    expect(
      dayAriaLabel({
        date: parseIsoDate('2026-01-07'),
        loggedPeriod: false,
        spotting: false,
        predicted: false,
        cycleDay: 7,
        isToday: false,
        mucusMark: 'strong',
      }),
    ).toBe('7 January 2026, cycle day 7, egg-white mucus');
  });

  it('names intercourse in the accessible label', () => {
    expect(
      dayAriaLabel({
        date: parseIsoDate('2026-01-08'),
        loggedPeriod: false,
        spotting: false,
        predicted: false,
        cycleDay: 8,
        isToday: false,
        mucusMark: 'weak',
        intercourse: true,
      }),
    ).toBe('8 January 2026, cycle day 8, cervical mucus, intercourse');
  });

  it('names other data in the accessible label', () => {
    expect(
      dayAriaLabel({
        date: parseIsoDate('2026-01-09'),
        loggedPeriod: false,
        spotting: false,
        predicted: false,
        cycleDay: 9,
        isToday: false,
        otherData: true,
      }),
    ).toBe('9 January 2026, cycle day 9, has other data');
  });

  it('names estimated fertile window without claiming certain ovulation', () => {
    expect(
      dayAriaLabel({
        date: parseIsoDate('2026-01-10'),
        loggedPeriod: false,
        spotting: false,
        predicted: false,
        fertile: true,
        ovulationEstimate: false,
        cycleDay: 10,
        isToday: false,
      }),
    ).toBe('10 January 2026, cycle day 10, estimated fertile window');

    expect(
      dayAriaLabel({
        date: parseIsoDate('2026-01-15'),
        loggedPeriod: false,
        spotting: false,
        predicted: false,
        fertile: true,
        ovulationEstimate: true,
        cycleDay: 15,
        isToday: false,
      }),
    ).toBe(
      '15 January 2026, cycle day 15, estimated fertile window, estimated ovulation',
    );
  });
});
