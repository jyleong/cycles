import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import {
  WEEKDAY_LABELS,
  addCalendarMonths,
  formatMonthTitle,
  mondayFirstGrid,
  yearMonthFromDate,
} from '../../src/ui/calendar/monthGrid';

describe('yearMonthFromDate', () => {
  it('reads local year and 1-based month from IsoDate', () => {
    expect(yearMonthFromDate(parseIsoDate('2026-01-15'))).toEqual({
      year: 2026,
      month: 1,
    });
    expect(yearMonthFromDate(parseIsoDate('2026-12-01'))).toEqual({
      year: 2026,
      month: 12,
    });
  });
});

describe('addCalendarMonths', () => {
  it('steps forward and back across year boundaries', () => {
    expect(addCalendarMonths({ year: 2026, month: 1 }, 1)).toEqual({
      year: 2026,
      month: 2,
    });
    expect(addCalendarMonths({ year: 2026, month: 1 }, -1)).toEqual({
      year: 2025,
      month: 12,
    });
    expect(addCalendarMonths({ year: 2026, month: 12 }, 1)).toEqual({
      year: 2027,
      month: 1,
    });
  });
});

describe('formatMonthTitle', () => {
  it('is English Month YYYY', () => {
    expect(formatMonthTitle({ year: 2026, month: 1 })).toBe('January 2026');
    expect(formatMonthTitle({ year: 2026, month: 9 })).toBe('September 2026');
  });
});

describe('mondayFirstGrid', () => {
  it('uses Monday-first weekday labels', () => {
    expect([...WEEKDAY_LABELS]).toEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
      'Sun',
    ]);
  });

  it('pads January 2026 from Monday 29 Dec 2025', () => {
    const cells = mondayFirstGrid({ year: 2026, month: 1 });
    expect(cells).toHaveLength(42);
    expect(cells[0]).toEqual({ date: '2025-12-29', inMonth: false });
    expect(cells[3]).toEqual({ date: '2026-01-01', inMonth: true });
    expect(cells[33]).toEqual({ date: '2026-01-31', inMonth: true });
    expect(cells[34]).toEqual({ date: '2026-02-01', inMonth: false });
    expect(cells[41]?.date).toBe('2026-02-08');
    expect(cells.filter((c) => c.inMonth)).toHaveLength(31);
  });

  it('pads February 2026 (Sunday start) with six leading days', () => {
    const cells = mondayFirstGrid({ year: 2026, month: 2 });
    expect(cells[0]?.date).toBe('2026-01-26');
    expect(cells[6]).toEqual({ date: '2026-02-01', inMonth: true });
    expect(cells.filter((c) => c.inMonth)).toHaveLength(28);
  });

  it('keeps civil dates consecutive across US DST spring-forward', () => {
    const cells = mondayFirstGrid({ year: 2026, month: 3 });
    const dates = cells.map((c) => c.date);
    expect(dates).toContain('2026-03-07');
    expect(dates).toContain('2026-03-08');
    expect(dates).toContain('2026-03-09');
    const i = dates.indexOf('2026-03-08');
    expect(dates[i - 1]).toBe('2026-03-07');
    expect(dates[i + 1]).toBe('2026-03-09');
  });
});
