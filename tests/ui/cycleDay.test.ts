import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import type { Flow, IsoDate } from '../../src/domain/types';
import { cycleDayNumber, lastPeriodStart } from '../../src/ui/today/cycleDay';

function flowMap(entries: Array<[string, Flow]>): Map<IsoDate, Flow> {
  return new Map(entries.map(([date, flow]) => [parseIsoDate(date), flow]));
}

describe('lastPeriodStart', () => {
  it('uses the last inferred Light+ period start', () => {
    const flows = flowMap([
      ['2026-01-01', 'medium'],
      ['2026-01-02', 'light'],
      ['2026-01-29', 'heavy'],
    ]);
    expect(lastPeriodStart(flows, parseIsoDate('2026-01-01'))).toBe('2026-01-29');
  });

  it('falls back to lastPeriodOnboarding when there is no Light+ run', () => {
    const onboard = parseIsoDate('2026-02-01');
    expect(lastPeriodStart(flowMap([['2026-02-03', 'spotting']]), onboard)).toBe(
      onboard,
    );
    expect(lastPeriodStart(new Map(), onboard)).toBe(onboard);
  });

  it('returns null when no inferred period and no onboarding date', () => {
    expect(lastPeriodStart(new Map(), null)).toBeNull();
  });
});

describe('cycleDayNumber', () => {
  it('is diffDays(lastPeriodStart, selected) + 1', () => {
    const start = parseIsoDate('2026-02-01');
    expect(cycleDayNumber(start, parseIsoDate('2026-02-01'))).toBe(1);
    expect(cycleDayNumber(start, parseIsoDate('2026-02-15'))).toBe(15);
  });

  it('is null when no last period exists', () => {
    expect(cycleDayNumber(null, parseIsoDate('2026-02-01'))).toBeNull();
  });
});
