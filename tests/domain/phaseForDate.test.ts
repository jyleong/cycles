import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import { fertileWindow } from '../../src/domain/fertileWindow';
import { phaseForDate } from '../../src/domain/phaseForDate';

const cycleStart = parseIsoDate('2026-01-01');
const periodLength = 5;
const cycleLength = 28;
const fertile = fertileWindow(cycleStart, cycleLength);

function phase(date: string) {
  return phaseForDate({
    date: parseIsoDate(date),
    cycleStart,
    periodLength,
    cycleLength,
    fertile,
  });
}

describe('phaseForDate', () => {
  it('period: dates from cycle start through periodLength days', () => {
    expect(phase('2026-01-01')).toBe('period');
    expect(phase('2026-01-05')).toBe('period');
  });

  it('follicular: a mid-follicular day after period and before fertile start', () => {
    expect(phase('2026-01-08')).toBe('follicular');
  });

  it('fertile: dates in the fertile window', () => {
    expect(phase('2026-01-10')).toBe('fertile');
    expect(phase('2026-01-15')).toBe('fertile');
    expect(phase('2026-01-16')).toBe('fertile');
  });

  it('luteal: after fertile end, before next cycle start', () => {
    expect(phase('2026-01-17')).toBe('luteal');
    expect(phase('2026-01-28')).toBe('luteal');
  });
});
