import { addDays, todayLocal } from '../domain/dates';
import { fertileWindow } from '../domain/fertileWindow';
import type { CycleInsights } from '../domain/insights';
import type { DayLog, IsoDate } from '../domain/types';

export type PdfDayRow = {
  date: string;
  flow: string;
  mucus: string;
  intercourse: string; // '' if omitted
  symptoms: string;
  note: string;
};

function formatAverage(n: number | null): string {
  if (n == null) return '—';
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function formatIntercourse(day: DayLog): string {
  if (day.intercourse == null) return '';
  const count = day.intercourse === 2 ? '2+' : String(day.intercourse);
  return day.intercourseProtection == null
    ? count
    : `${count} ${day.intercourseProtection}`;
}

function formatSymptoms(day: DayLog): string {
  return day.symptoms
    .map((s) =>
      s.intensity != null && s.intensity !== 'none'
        ? `${s.id} (${s.intensity})`
        : s.id,
    )
    .join(', ');
}

function last31Dates(today: IsoDate): IsoDate[] {
  const dates: IsoDate[] = [];
  for (let offset = 30; offset >= 0; offset -= 1) {
    dates.push(addDays(today, -offset));
  }
  return dates;
}

function fertileLineFor(insights: CycleInsights, today: IsoDate): string {
  if (insights.currentCycleDay == null) {
    return 'Estimated fertile window: —';
  }
  const cycleStart = addDays(today, -(insights.currentCycleDay - 1));
  let cycleLength: number | null = null;
  if (insights.daysUntilPredictedPeriod != null) {
    cycleLength =
      insights.currentCycleDay + insights.daysUntilPredictedPeriod - 1;
  } else if (insights.averageCycleLength != null) {
    cycleLength = Math.round(insights.averageCycleLength);
  }
  if (cycleLength == null || cycleLength <= 0) {
    return 'Estimated fertile window: —';
  }
  const window = fertileWindow(cycleStart, cycleLength);
  return `Estimated fertile window: ${window.start} – ${window.end}`;
}

export function buildPdfModel(args: {
  insights: CycleInsights;
  recentDays: DayLog[];
  omitIntercourse: boolean;
  disclaimer: string;
}): {
  title: string;
  exportedAt: string;
  disclaimer: string;
  averagesLine: string;
  cycleLengthsLine: string;
  fertileLine: string;
  rows: PdfDayRow[];
} {
  const today = todayLocal();
  const byDate = new Map<string, DayLog>();
  for (const log of args.recentDays) {
    byDate.set(log.date, log);
  }

  const rows: PdfDayRow[] = last31Dates(today).map((date) => {
    const log = byDate.get(date);
    if (log == null) {
      return {
        date,
        flow: '',
        mucus: '',
        intercourse: '',
        symptoms: '',
        note: '',
      };
    }
    return {
      date,
      flow: log.flow ?? '',
      mucus: log.mucus ?? '',
      intercourse: args.omitIntercourse ? '' : formatIntercourse(log),
      symptoms: formatSymptoms(log),
      note: log.note ?? '',
    };
  });

  const lengths = args.insights.lastSixCycleLengths;
  const cycleLengthsLine =
    lengths.length === 0
      ? 'Last 6 cycle lengths: none yet'
      : `Last 6 cycle lengths: ${lengths.join(', ')}`;

  return {
    title: 'Cycles summary',
    exportedAt: today,
    disclaimer: args.disclaimer,
    averagesLine: `Average cycle length ${formatAverage(args.insights.averageCycleLength)} days · average period length ${formatAverage(args.insights.averagePeriodLength)} days · current cycle day ${args.insights.currentCycleDay ?? '—'}`,
    cycleLengthsLine,
    fertileLine: fertileLineFor(args.insights, today),
    rows,
  };
}
