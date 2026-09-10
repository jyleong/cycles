import { describe, it, expect } from 'vitest';
import { reminderLines } from '../../src/ui/reminders/reminderLines';

describe('reminderLines', () => {
  it('returns no lines when both toggles are off', () => {
    expect(
      reminderLines({
        notificationPeriodReminder: false,
        notificationDailyLog: false,
        daysUntilPredictedPeriod: 0,
      }),
    ).toEqual([]);
  });

  it('period today when reminder on and daysUntil is 0', () => {
    expect(
      reminderLines({
        notificationPeriodReminder: true,
        notificationDailyLog: false,
        daysUntilPredictedPeriod: 0,
      }),
    ).toEqual(['Period may start today (estimate).']);
  });

  it('period tomorrow when reminder on and daysUntil is 1', () => {
    expect(
      reminderLines({
        notificationPeriodReminder: true,
        notificationDailyLog: false,
        daysUntilPredictedPeriod: 1,
      }),
    ).toEqual(['Period may start tomorrow (estimate).']);
  });

  it('omits period line when daysUntil is neither 0 nor 1', () => {
    expect(
      reminderLines({
        notificationPeriodReminder: true,
        notificationDailyLog: false,
        daysUntilPredictedPeriod: 2,
      }),
    ).toEqual([]);
    expect(
      reminderLines({
        notificationPeriodReminder: true,
        notificationDailyLog: false,
        daysUntilPredictedPeriod: -1,
      }),
    ).toEqual([]);
    expect(
      reminderLines({
        notificationPeriodReminder: true,
        notificationDailyLog: false,
        daysUntilPredictedPeriod: null,
      }),
    ).toEqual([]);
  });

  it('daily line when daily toggle on, regardless of period prediction', () => {
    expect(
      reminderLines({
        notificationPeriodReminder: false,
        notificationDailyLog: true,
        daysUntilPredictedPeriod: null,
      }),
    ).toEqual(['Log if anything happened today.']);
  });

  it('combines period and daily lines when both apply', () => {
    expect(
      reminderLines({
        notificationPeriodReminder: true,
        notificationDailyLog: true,
        daysUntilPredictedPeriod: 1,
      }),
    ).toEqual([
      'Period may start tomorrow (estimate).',
      'Log if anything happened today.',
    ]);
  });
});
