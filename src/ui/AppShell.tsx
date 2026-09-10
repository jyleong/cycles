import { useSyncExternalStore } from 'react';
import { Outlet, useLocation } from 'react-router';
import {
  averages,
  buildCycles,
  buildInsights,
  inferPeriods,
  predict,
  todayLocal,
} from '../domain';
import { useDb } from './DbProvider';
import { Nav } from './Nav';
import { UpcomingBanner } from './reminders/UpcomingBanner';
import {
  remindersVersion,
  subscribeReminders,
} from './reminders/remindersVersion';
import { reminderLines } from './reminders/reminderLines';
import { lastPeriodStart } from './today/cycleDay';

export function AppShell() {
  const repo = useDb();
  useLocation();
  useSyncExternalStore(subscribeReminders, remindersVersion, remindersVersion);
  const today = todayLocal();
  const meta = repo.getMeta();
  const flowByDate = repo.listFlowByDate();
  const cycles = buildCycles(inferPeriods(flowByDate));
  const avg = averages(cycles);
  const currentCycleStart = lastPeriodStart(flowByDate, meta.lastPeriodOnboarding);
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
  const lines = reminderLines({
    notificationPeriodReminder: meta.notificationPeriodReminder,
    notificationDailyLog: meta.notificationDailyLog,
    daysUntilPredictedPeriod: insights.daysUntilPredictedPeriod,
  });

  return (
    <div className="app-shell">
      <main className="app-shell__main">
        <UpcomingBanner lines={lines} />
        <Outlet />
      </main>
      <Nav />
    </div>
  );
}
