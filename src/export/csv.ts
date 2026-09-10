import type { DayLog } from '../domain/types';

const HEADER =
  'date,flow,mucus,intercourse,intercourse_protection,symptoms,tags,note';

function needsQuotes(value: string): boolean {
  return /[",\r\n]/.test(value);
}

function csvField(value: string): string {
  if (!needsQuotes(value)) return value;
  return `"${value.replaceAll('"', '""')}"`;
}

function scalar(value: string | number | null | undefined): string {
  if (value == null) return '';
  return String(value);
}

function dayRow(day: DayLog): string {
  const cells = [
    day.date,
    scalar(day.flow),
    scalar(day.mucus),
    scalar(day.intercourse),
    scalar(day.intercourseProtection),
    JSON.stringify(day.symptoms ?? []),
    JSON.stringify(day.tags ?? []),
    day.note ?? '',
  ];
  return cells.map(csvField).join(',');
}

/** RFC4180 CSV of day logs, sorted by date ascending. */
export function daysToCsv(days: DayLog[]): string {
  const rows = [...days]
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .map(dayRow);
  return `${[HEADER, ...rows].join('\n')}\n`;
}
