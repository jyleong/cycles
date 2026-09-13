import { describe, it, expect } from 'vitest';
import { addDays, parseIsoDate, todayLocal } from '../../src/domain/dates';
import { fertileWindow } from '../../src/domain/fertileWindow';
import type { CycleInsights } from '../../src/domain/insights';
import type { DayLog } from '../../src/domain/types';
import { buildPdfModel } from '../../src/export/pdfModel';
import { DISCLAIMER_COPY } from '../../src/ui/DisclaimerBanner';

function emptyInsights(overrides: Partial<CycleInsights> = {}): CycleInsights {
  return {
    averageCycleLength: null,
    averagePeriodLength: null,
    lastSixCycleLengths: [],
    currentCycleDay: null,
    daysUntilPredictedPeriod: null,
    symptomFrequencyByPhase: [],
    eggWhiteDaysThisCycle: [],
    intercourseDaysThisCycle: [],
    intercourseInEstimatedFertileWindow: false,
    intercourseOnEggWhiteDays: [],
    ...overrides,
  };
}

function day(overrides: Partial<DayLog> & Pick<DayLog, 'date'>): DayLog {
  return {
    flow: null,
    mucus: null,
    mucusSensation: null,
    intercourse: null,
    intercourseProtection: null,
    symptoms: [],
    tags: [],
    note: '',
    updatedAt: '2026-09-13T12:00:00.000Z',
    ...overrides,
  };
}

function tableDump(
  rows: Array<{
    date: string;
    flow: string;
    mucus: string;
    intercourse: string;
    symptoms: string;
    note: string;
  }>,
): string {
  return rows
    .map((row) =>
      [row.date, row.flow, row.mucus, row.intercourse, row.symptoms, row.note].join(
        '|',
      ),
    )
    .join('\n');
}

describe('buildPdfModel', () => {
  it('omits intercourse from rows and from a joined dump of table fields', () => {
    const today = todayLocal();
    const model = buildPdfModel({
      insights: emptyInsights(),
      recentDays: [
        day({
          date: today,
          flow: 'light',
          mucus: 'egg_white',
          intercourse: 2,
          intercourseProtection: 'condom',
          note: 'clinic visit',
        }),
      ],
      omitIntercourse: true,
      disclaimer: DISCLAIMER_COPY,
    });

    const todayRow = model.rows.find((row) => row.date === today);
    expect(todayRow).toBeDefined();
    expect(todayRow!.intercourse).toBe('');
    expect(model.rows.every((row) => row.intercourse === '')).toBe(true);

    const dump = tableDump(model.rows);
    expect(dump).not.toContain('2+');
    expect(dump).not.toContain('condom');
    expect(dump.toLowerCase()).not.toContain('intercourse');
  });

  it('includes intercourse values when omit is false', () => {
    const today = todayLocal();
    const model = buildPdfModel({
      insights: emptyInsights(),
      recentDays: [
        day({
          date: today,
          intercourse: 2,
          intercourseProtection: 'condom',
        }),
      ],
      omitIntercourse: false,
      disclaimer: DISCLAIMER_COPY,
    });

    const todayRow = model.rows.find((row) => row.date === today);
    expect(todayRow).toBeDefined();
    expect(todayRow!.intercourse).not.toBe('');
    expect(todayRow!.intercourse).toContain('2+');
    expect(tableDump(model.rows)).toContain('2+');
  });

  it('uses last 31 days relative to today, Cycles summary title, and estimate-labeled fertile window', () => {
    const today = todayLocal();
    const tooOld = addDays(today, -31);
    const inWindow = addDays(today, -30);
    const cycleStart = addDays(today, -17);
    const cycleLength = 28;
    const window = fertileWindow(cycleStart, cycleLength);

    const model = buildPdfModel({
      insights: emptyInsights({
        averageCycleLength: 28,
        averagePeriodLength: 5,
        lastSixCycleLengths: [28, 28, 29, 27, 28, 28],
        currentCycleDay: 18,
        daysUntilPredictedPeriod: 11,
      }),
      recentDays: [
        day({ date: tooOld, flow: 'heavy', note: 'too-old' }),
        day({
          date: inWindow,
          flow: 'medium',
          mucus: 'sticky',
          symptoms: [{ id: 'cramps', intensity: 'mild' }],
          note: 'in-window',
        }),
        day({ date: parseIsoDate('2099-01-01'), note: 'future' }),
      ],
      omitIntercourse: false,
      disclaimer: DISCLAIMER_COPY,
    });

    expect(model.title).toBe('Cycles summary');
    expect(model.exportedAt).toBe(today);
    expect(model.disclaimer).toBe(DISCLAIMER_COPY);
    expect(model.rows).toHaveLength(31);
    expect(model.rows[0]?.date).toBe(inWindow);
    expect(model.rows[model.rows.length - 1]?.date).toBe(today);
    expect(model.rows.some((row) => row.date === tooOld)).toBe(false);
    expect(model.rows.some((row) => row.note === 'too-old')).toBe(false);
    expect(model.rows.some((row) => row.note === 'future')).toBe(false);

    const first = model.rows[0]!;
    expect(first.flow).toBe('medium');
    expect(first.mucus).toBe('sticky');
    expect(first.symptoms).toContain('cramps');
    expect(first.note).toBe('in-window');

    expect(model.averagesLine).toMatch(/28/);
    expect(model.averagesLine).toMatch(/5/);
    expect(model.averagesLine).toMatch(/18/);
    expect(model.cycleLengthsLine).toContain('28, 28, 29, 27, 28, 28');
    expect(model.fertileLine.toLowerCase()).toContain('estimate');
    expect(model.fertileLine).toContain(window.start);
    expect(model.fertileLine).toContain(window.end);
  });
});
