import { addDays, compareIso } from '../../domain/dates';
import { averages } from '../../domain/averages';
import { buildCycles } from '../../domain/buildCycles';
import { fertileWindow } from '../../domain/fertileWindow';
import { inferPeriods, isPeriodFlow } from '../../domain/inferPeriods';
import { predict, type Prediction } from '../../domain/predict';
import type { DayLog, Flow, IsoDate } from '../../domain/types';
import { cycleDayNumber, lastPeriodStart } from '../today/cycleDay';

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

export type MucusMark = 'weak' | 'strong';

export type CalendarMarks = {
  lastPeriodStart: IsoDate | null;
  prediction: Prediction | null;
  predictedDates: ReadonlySet<IsoDate>;
  fertileDates: ReadonlySet<IsoDate>;
  ovulationEstimateDates: ReadonlySet<IsoDate>;
};

export type DayVisual = {
  loggedPeriod: boolean;
  spotting: boolean;
  predicted: boolean;
  fertile: boolean;
  ovulationEstimate: boolean;
  cycleDay: number | null;
  mucusMark: MucusMark | null;
  intercourse: boolean;
  otherData: boolean;
};

export type LoggedMucus = NonNullable<DayLog['mucus']>;

/** Non-null mucus only; Clear/`null` is omitted (not recorded). */
export function mucusByDateFromDays(
  days: readonly DayLog[],
): Map<IsoDate, LoggedMucus> {
  const map = new Map<IsoDate, LoggedMucus>();
  for (const day of days) {
    if (day.mucus != null) map.set(day.date, day.mucus);
  }
  return map;
}

export function mucusMarkFor(mucus: LoggedMucus | null | undefined): MucusMark | null {
  if (mucus == null) return null;
  return mucus === 'egg_white' ? 'strong' : 'weak';
}

/** Dates with logged intercourse (count 1 or 2+); null = not logged. */
export function intercourseDatesFromDays(
  days: readonly DayLog[],
): ReadonlySet<IsoDate> {
  const set = new Set<IsoDate>();
  for (const day of days) {
    if (day.intercourse != null) set.add(day.date);
  }
  return set;
}

/** True when note, tags, or symptoms are present (independent of flow/mucus/intercourse). */
export function dayHasOtherData(day: Pick<DayLog, 'note' | 'tags' | 'symptoms'>): boolean {
  return (
    day.note.trim().length > 0 ||
    day.tags.length > 0 ||
    day.symptoms.length > 0
  );
}

/** Dates with note, tags, or symptoms. */
export function otherDataDatesFromDays(
  days: readonly DayLog[],
): ReadonlySet<IsoDate> {
  const set = new Set<IsoDate>();
  for (const day of days) {
    if (dayHasOtherData(day)) set.add(day.date);
  }
  return set;
}

/** Inclusive civil-date set from start through end. */
export function inclusiveDateSet(start: IsoDate, end: IsoDate): Set<IsoDate> {
  const set = new Set<IsoDate>();
  let date = start;
  while (compareIso(date, end) <= 0) {
    set.add(date);
    date = addDays(date, 1);
  }
  return set;
}

function emptyMarks(): CalendarMarks {
  return {
    lastPeriodStart: null,
    prediction: null,
    predictedDates: new Set(),
    fertileDates: new Set(),
    ovulationEstimateDates: new Set(),
  };
}

export function calendarMarks(args: {
  flowByDate: ReadonlyMap<IsoDate, Flow>;
  lastPeriodOnboarding: IsoDate | null;
  typicalCycleLength: number;
  typicalPeriodLength: number;
}): CalendarMarks {
  const start = lastPeriodStart(args.flowByDate, args.lastPeriodOnboarding);
  if (start == null) {
    return emptyMarks();
  }

  const prediction = predict({
    lastPeriodStart: start,
    averages: averages(buildCycles(inferPeriods(args.flowByDate))),
    defaults: {
      typicalCycleLength: args.typicalCycleLength,
      typicalPeriodLength: args.typicalPeriodLength,
    },
  });

  const predictedDates = new Set<IsoDate>();
  let date = prediction.periodStart;
  while (compareIso(date, prediction.periodEndInclusive) <= 0) {
    const flow = args.flowByDate.get(date);
    if (flow == null || !isPeriodFlow(flow)) {
      predictedDates.add(date);
    }
    date = addDays(date, 1);
  }

  const fertileDates = new Set<IsoDate>();
  const ovulationEstimateDates = new Set<IsoDate>();
  const cycleLength = prediction.cycleLengthUsed;
  // Current cycle from last period; next from predicted period start (same length).
  for (const cycleStart of [start, prediction.periodStart]) {
    const window = fertileWindow(cycleStart, cycleLength);
    for (const d of inclusiveDateSet(window.start, window.end)) {
      fertileDates.add(d);
    }
    ovulationEstimateDates.add(window.ovulationEstimate);
  }

  return {
    lastPeriodStart: start,
    prediction,
    predictedDates,
    fertileDates,
    ovulationEstimateDates,
  };
}

export function dayVisual(
  date: IsoDate,
  flowByDate: ReadonlyMap<IsoDate, Flow>,
  marks: CalendarMarks,
  mucusByDate: ReadonlyMap<IsoDate, LoggedMucus> = new Map(),
  intercourseDates: ReadonlySet<IsoDate> = new Set(),
  otherDataDates: ReadonlySet<IsoDate> = new Set(),
): DayVisual {
  const flow = flowByDate.get(date);
  const loggedPeriod = flow != null && isPeriodFlow(flow);
  const n = cycleDayNumber(marks.lastPeriodStart, date);
  return {
    loggedPeriod,
    spotting: flow === 'spotting',
    predicted: !loggedPeriod && marks.predictedDates.has(date),
    fertile: marks.fertileDates.has(date),
    ovulationEstimate: marks.ovulationEstimateDates.has(date),
    cycleDay: n != null && n >= 1 ? n : null,
    mucusMark: mucusMarkFor(mucusByDate.get(date)),
    intercourse: intercourseDates.has(date),
    otherData: otherDataDates.has(date),
  };
}

export function dayAriaLabel(args: {
  date: IsoDate;
  loggedPeriod: boolean;
  spotting: boolean;
  predicted: boolean;
  fertile?: boolean;
  ovulationEstimate?: boolean;
  cycleDay: number | null;
  isToday: boolean;
  mucusMark?: MucusMark | null;
  intercourse?: boolean;
  otherData?: boolean;
}): string {
  const parts = [formatLongDate(args.date)];
  if (args.isToday) parts.push('today');
  if (args.cycleDay != null) parts.push(`cycle day ${args.cycleDay}`);
  if (args.loggedPeriod) parts.push('logged period');
  else if (args.predicted) parts.push('predicted period');
  if (args.spotting) parts.push('spotting');
  if (args.fertile) parts.push('estimated fertile window');
  if (args.ovulationEstimate) parts.push('estimated ovulation');
  if (args.mucusMark === 'strong') parts.push('egg-white mucus');
  else if (args.mucusMark === 'weak') parts.push('cervical mucus');
  if (args.intercourse) parts.push('intercourse');
  if (args.otherData) parts.push('has other data');
  return parts.join(', ');
}

function formatLongDate(date: IsoDate): string {
  const month = MONTH_NAMES[Number(date.slice(5, 7)) - 1];
  if (month == null) {
    throw new Error(`Invalid date: ${date}`);
  }
  return `${Number(date.slice(8, 10))} ${month} ${date.slice(0, 4)}`;
}
