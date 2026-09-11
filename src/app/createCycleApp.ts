import { MOOD_IDS, PAIN_IDS } from '../domain/catalog';
import {
  averages,
  buildCycles,
  buildInsights,
  inferPeriods,
  predict,
  todayLocal,
  type CycleInsights,
} from '../domain';
import type { CustomTag, DayLog, Flow, IsoDate } from '../domain/types';
import { daysToCsv } from '../export/csv';
import { serializeBackup, type BackupFile } from '../export/json';
import type { CycleRepo } from '../storage/repo';
import {
  calendarMarks,
  intercourseDatesFromDays,
  mucusByDateFromDays,
  otherDataDatesFromDays,
  type CalendarMarks,
  type LoggedMucus,
} from '../ui/calendar/calendarModel';
import {
  monthGrid,
  type MonthCell,
  type YearMonth,
} from '../ui/calendar/monthGrid';
import { reminderLines } from '../ui/reminders/reminderLines';
import { notifyRemindersChanged } from '../ui/reminders/remindersVersion';
import { cycleDayNumber, lastPeriodStart } from '../ui/today/cycleDay';
import { applyOnboarding } from './applyOnboarding';
import {
  ensureCustomTag as ensureCustomTagOnRepo,
  logFlow as logFlowOnRepo,
  logIntercourse as logIntercourseOnRepo,
  logMucus as logMucusOnRepo,
  logNote as logNoteOnRepo,
  logSymptoms as logSymptomsOnRepo,
  logTags as logTagsOnRepo,
  type IntercourseUpdate,
} from './logUpdates';

const CATALOG_SYMPTOM_IDS: string[] = [...PAIN_IDS, ...MOOD_IDS];

export type TodayView = {
  day: DayLog | null;
  cycleDay: number | null;
  visibleSymptomIds: string[] | null;
  tags: CustomTag[];
};

export type CalendarView = {
  cells: MonthCell[];
  today: IsoDate;
  flowByDate: ReadonlyMap<IsoDate, Flow>;
  mucusByDate: Map<IsoDate, LoggedMucus>;
  intercourseDates: ReadonlySet<IsoDate>;
  otherDataDates: ReadonlySet<IsoDate>;
  marks: CalendarMarks;
  cycleDayToday: number | null;
};

export type SettingsView = {
  visibleSymptomIds: string[] | null;
  notificationPeriodReminder: boolean;
  notificationDailyLog: boolean;
  typicalCycleLength: number;
  typicalPeriodLength: number;
};

export type CycleApp = {
  isOnboarded(): boolean;
  getOnboardingDefaults(): {
    typicalCycleLength: number;
    typicalPeriodLength: number;
  };
  applyOnboarding(input: {
    lastPeriodOnboarding: IsoDate;
    typicalCycleLength: number;
    typicalPeriodLength: number;
  }): void;

  getTodayView(date: IsoDate): TodayView;
  logFlow(date: IsoDate, flow: Flow | null): DayLog;
  logMucus(date: IsoDate, mucus: DayLog['mucus']): DayLog;
  logIntercourse(date: IsoDate, fields: IntercourseUpdate): DayLog;
  logSymptoms(date: IsoDate, symptoms: DayLog['symptoms']): DayLog;
  logNote(date: IsoDate, note: string): DayLog;
  logTags(date: IsoDate, tags: string[]): DayLog;
  ensureCustomTag(label: string): CustomTag;

  getCalendarView(month: YearMonth): CalendarView;
  getInsights(): CycleInsights;
  getReminderLines(): string[];

  getSettingsView(): SettingsView;
  setPeriodReminder(on: boolean): void;
  setDailyLogReminder(on: boolean): void;
  setSymptomShown(id: string, show: boolean): void;
  setTypicalLengths(input: {
    typicalCycleLength: number;
    typicalPeriodLength: number;
  }): void;

  exportJson(): string;
  exportCsv(): string;
  restoreBackup(backup: BackupFile): void;
};

function nextVisibleSymptomIds(
  current: string[] | null,
  id: string,
  show: boolean,
): string[] | null {
  const base = current ?? [...CATALOG_SYMPTOM_IDS];
  const next = show
    ? base.includes(id)
      ? base
      : [...base, id]
    : base.filter((x) => x !== id);
  if (
    next.length === CATALOG_SYMPTOM_IDS.length &&
    CATALOG_SYMPTOM_IDS.every((cid) => next.includes(cid))
  ) {
    return null;
  }
  return next;
}

export function createCycleApp(repo: CycleRepo): CycleApp {
  function snapshot() {
    const today = todayLocal();
    const meta = repo.getMeta();
    const flowByDate = repo.listFlowByDate();
    const cycles = buildCycles(inferPeriods(flowByDate));
    const avg = averages(cycles);
    const currentCycleStart = lastPeriodStart(
      flowByDate,
      meta.lastPeriodOnboarding,
    );
    const prediction =
      currentCycleStart == null
        ? null
        : predict({
            lastPeriodStart: currentCycleStart,
            averages: avg,
            defaults: {
              typicalCycleLength: meta.typicalCycleLength,
              typicalPeriodLength: meta.typicalPeriodLength,
            },
          });
    const currentCycleLength = prediction?.cycleLengthUsed ?? null;
    const insights = buildInsights({
      today,
      cycles,
      averages: avg,
      prediction,
      days: repo.exportAll().days,
      currentCycleStart,
      currentCycleLength,
    });
    return { today, meta, flowByDate, insights };
  }

  return {
    isOnboarded() {
      return repo.getMeta().lastPeriodOnboarding != null;
    },

    getOnboardingDefaults() {
      const meta = repo.getMeta();
      return {
        typicalCycleLength: meta.typicalCycleLength,
        typicalPeriodLength: meta.typicalPeriodLength,
      };
    },

    applyOnboarding(input) {
      applyOnboarding(repo, input);
    },

    getTodayView(date) {
      const { meta, flowByDate } = snapshot();
      return {
        day: repo.getDay(date),
        cycleDay: cycleDayNumber(
          lastPeriodStart(flowByDate, meta.lastPeriodOnboarding),
          date,
        ),
        visibleSymptomIds: meta.visibleSymptomIds,
        tags: repo.listTags(),
      };
    },

    logFlow(date, flow) {
      return logFlowOnRepo(repo, date, flow);
    },
    logMucus(date, mucus) {
      return logMucusOnRepo(repo, date, mucus);
    },
    logIntercourse(date, fields) {
      return logIntercourseOnRepo(repo, date, fields);
    },
    logSymptoms(date, symptoms) {
      return logSymptomsOnRepo(repo, date, symptoms);
    },
    logNote(date, note) {
      return logNoteOnRepo(repo, date, note);
    },
    logTags(date, tags) {
      return logTagsOnRepo(repo, date, tags);
    },
    ensureCustomTag(label) {
      return ensureCustomTagOnRepo(repo, label);
    },

    getCalendarView(month) {
      const { today, meta, flowByDate } = snapshot();
      const cells = monthGrid(month);
      const first = cells[0];
      const last = cells[cells.length - 1];
      const daysInView =
        first != null && last != null
          ? repo.listDays(first.date, last.date)
          : [];
      const marks = calendarMarks({
        flowByDate,
        lastPeriodOnboarding: meta.lastPeriodOnboarding,
        typicalCycleLength: meta.typicalCycleLength,
        typicalPeriodLength: meta.typicalPeriodLength,
      });
      return {
        cells,
        today,
        flowByDate,
        mucusByDate: mucusByDateFromDays(daysInView),
        intercourseDates: intercourseDatesFromDays(daysInView),
        otherDataDates: otherDataDatesFromDays(daysInView),
        marks,
        cycleDayToday: cycleDayNumber(marks.lastPeriodStart, today),
      };
    },

    getInsights() {
      return snapshot().insights;
    },

    getReminderLines() {
      const { meta, insights } = snapshot();
      return reminderLines({
        notificationPeriodReminder: meta.notificationPeriodReminder,
        notificationDailyLog: meta.notificationDailyLog,
        daysUntilPredictedPeriod: insights.daysUntilPredictedPeriod,
      });
    },

    getSettingsView() {
      const meta = repo.getMeta();
      return {
        visibleSymptomIds: meta.visibleSymptomIds,
        notificationPeriodReminder: meta.notificationPeriodReminder,
        notificationDailyLog: meta.notificationDailyLog,
        typicalCycleLength: meta.typicalCycleLength,
        typicalPeriodLength: meta.typicalPeriodLength,
      };
    },

    setPeriodReminder(on) {
      repo.setMeta({ notificationPeriodReminder: on });
      notifyRemindersChanged();
      if (on && typeof Notification !== 'undefined') {
        void Notification.requestPermission();
      }
    },

    setDailyLogReminder(on) {
      repo.setMeta({ notificationDailyLog: on });
      notifyRemindersChanged();
    },

    setSymptomShown(id, show) {
      repo.setMeta({
        visibleSymptomIds: nextVisibleSymptomIds(
          repo.getMeta().visibleSymptomIds,
          id,
          show,
        ),
      });
    },

    setTypicalLengths(input) {
      repo.setMeta({
        typicalCycleLength: input.typicalCycleLength,
        typicalPeriodLength: input.typicalPeriodLength,
      });
      notifyRemindersChanged();
    },

    exportJson() {
      return serializeBackup(repo.exportAll());
    },

    exportCsv() {
      return daysToCsv(repo.exportAll().days);
    },

    restoreBackup(backup) {
      repo.replaceAll({
        meta: backup.meta,
        days: backup.days,
        tags: backup.tags,
      });
      notifyRemindersChanged();
    },
  };
}
