import type { IsoDate } from './types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

export function isValidIsoDate(s: string): s is IsoDate {
  return ISO_DATE_RE.test(s);
}

export function parseIsoDate(s: string): IsoDate {
  if (!isValidIsoDate(s)) {
    throw new Error(`Invalid IsoDate: ${s}`);
  }
  return s;
}

export function todayLocal(now: Date = new Date()): IsoDate {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return parseIsoDate(`${y}-${m}-${day}`);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return fromDayNumber(toDayNumber(date) + days);
}

export function diffDays(a: IsoDate, b: IsoDate): number {
  return toDayNumber(b) - toDayNumber(a);
}

export function compareIso(a: IsoDate, b: IsoDate): number {
  return toDayNumber(a) - toDayNumber(b);
}

function toDayNumber(d: IsoDate): number {
  const y = Number(d.slice(0, 4));
  const m = Number(d.slice(5, 7));
  const day = Number(d.slice(8, 10));
  return Math.floor(Date.UTC(y, m - 1, day) / MS_PER_DAY);
}

function fromDayNumber(dayNumber: number): IsoDate {
  const d = new Date(dayNumber * MS_PER_DAY);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return parseIsoDate(`${y}-${m}-${day}`);
}
