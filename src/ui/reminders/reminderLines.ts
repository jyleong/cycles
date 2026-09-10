export type ReminderLinesInput = {
  notificationPeriodReminder: boolean;
  notificationDailyLog: boolean;
  daysUntilPredictedPeriod: number | null;
};

export function reminderLines(input: ReminderLinesInput): string[] {
  const lines: string[] = [];
  if (input.notificationPeriodReminder) {
    if (input.daysUntilPredictedPeriod === 0) {
      lines.push('Period may start today (estimate).');
    } else if (input.daysUntilPredictedPeriod === 1) {
      lines.push('Period may start tomorrow (estimate).');
    }
  }
  if (input.notificationDailyLog) {
    lines.push('Log if anything happened today.');
  }
  return lines;
}
