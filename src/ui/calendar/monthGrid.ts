import { addDays, parseIsoDate } from '../../domain/dates';
import type { IsoDate } from '../../domain/types';

/** Monday-first week; document in Settings later if a Sunday-first option is added. */
export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export type YearMonth = { year: number; month: number };

export type MonthCell = {
  date: IsoDate;
  inMonth: boolean;
};

export function yearMonthFromDate(date: IsoDate): YearMonth {
  return {
    year: Number(date.slice(0, 4)),
    month: Number(date.slice(5, 7)),
  };
}

export function addCalendarMonths(ym: YearMonth, delta: number): YearMonth {
  const total = ym.year * 12 + (ym.month - 1) + delta;
  const year = Math.floor(total / 12);
  const month = ((total % 12) + 12) % 12 + 1;
  return { year, month };
}

export function formatMonthTitle(ym: YearMonth): string {
  const name = MONTH_NAMES[ym.month - 1];
  if (name == null) {
    throw new Error(`Invalid month: ${ym.month}`);
  }
  return `${name} ${ym.year}`;
}

export function mondayFirstGrid(ym: YearMonth): MonthCell[] {
  const start = monthStart(ym);
  const nextStart = monthStart(addCalendarMonths(ym, 1));
  let date = addDays(start, -mondayOffset(start));
  const cells: MonthCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    cells.push({
      date,
      inMonth: date >= start && date < nextStart,
    });
    date = addDays(date, 1);
  }
  return cells;
}

function monthStart(ym: YearMonth): IsoDate {
  return parseIsoDate(`${ym.year}-${String(ym.month).padStart(2, '0')}-01`);
}

/** 0 = Monday … 6 = Sunday. Uses UTC civil fields so local TZ cannot shift the day. */
function mondayOffset(date: IsoDate): number {
  const y = Number(date.slice(0, 4));
  const m = Number(date.slice(5, 7));
  const d = Number(date.slice(8, 10));
  const sundayZero = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return (sundayZero + 6) % 7;
}
