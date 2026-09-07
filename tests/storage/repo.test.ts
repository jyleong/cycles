import { describe, it, expect, beforeEach } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import type { DayLog, CustomTag, Meta } from '../../src/domain/types';
import { SCHEMA_VERSION } from '../../src/storage/schema';
import { openMemoryDb } from '../../src/storage/sqlite';
import type { CycleRepo } from '../../src/storage/repo';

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
    updatedAt: '2026-03-01T12:00:00.000Z',
    ...overrides,
  };
}

describe('CycleRepo', () => {
  let repo: CycleRepo;

  beforeEach(async () => {
    ({ repo } = await openMemoryDb());
  });

  it('upserts and gets a day', () => {
    const log = day({
      date: parseIsoDate('2026-03-08'),
      flow: 'medium',
      mucus: 'egg_white',
      mucusSensation: 'slippery',
      intercourse: 1,
      intercourseProtection: 'condom',
      note: 'logged',
    });
    repo.upsertDay(log);
    expect(repo.getDay(parseIsoDate('2026-03-08'))).toEqual(log);
    expect(repo.getDay(parseIsoDate('2026-03-09'))).toBeNull();
  });

  it('listFlowByDate skips null flow and includes spotting', () => {
    repo.upsertDay(
      day({ date: parseIsoDate('2026-03-01'), flow: null, note: 'symptoms only' }),
    );
    repo.upsertDay(day({ date: parseIsoDate('2026-03-02'), flow: 'spotting' }));
    repo.upsertDay(day({ date: parseIsoDate('2026-03-03'), flow: 'light' }));

    const flows = repo.listFlowByDate();
    expect([...flows.entries()]).toEqual([
      [parseIsoDate('2026-03-02'), 'spotting'],
      [parseIsoDate('2026-03-03'), 'light'],
    ]);
    expect(flows.has(parseIsoDate('2026-03-01'))).toBe(false);
  });

  it('deletes a day', () => {
    const date = parseIsoDate('2026-03-08');
    repo.upsertDay(day({ date, flow: 'heavy' }));
    repo.deleteDay(date);
    expect(repo.getDay(date)).toBeNull();
    expect(repo.listFlowByDate().size).toBe(0);
  });

  it('seeds default meta and patches without touching schemaVersion or createdAt', () => {
    const original = repo.getMeta();
    expect(original.schemaVersion).toBe(SCHEMA_VERSION);
    expect(original.typicalCycleLength).toBe(28);
    expect(original.typicalPeriodLength).toBe(5);
    expect(original.lastPeriodOnboarding).toBeNull();
    expect(original.omitIntercourseFromPdf).toBe(false);
    expect(original.visibleSymptomIds).toBeNull();
    expect(original.notificationPeriodReminder).toBe(false);
    expect(original.notificationDailyLog).toBe(false);
    expect(original.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);

    repo.setMeta({
      typicalCycleLength: 30,
      typicalPeriodLength: 6,
      lastPeriodOnboarding: parseIsoDate('2026-02-01'),
      omitIntercourseFromPdf: true,
      visibleSymptomIds: ['cramps', 'headache'],
      notificationPeriodReminder: true,
      notificationDailyLog: true,
    });

    const patched = repo.getMeta();
    expect(patched.schemaVersion).toBe(original.schemaVersion);
    expect(patched.createdAt).toBe(original.createdAt);
    expect(patched.typicalCycleLength).toBe(30);
    expect(patched.typicalPeriodLength).toBe(6);
    expect(patched.lastPeriodOnboarding).toBe('2026-02-01');
    expect(patched.omitIntercourseFromPdf).toBe(true);
    expect(patched.visibleSymptomIds).toEqual(['cramps', 'headache']);
    expect(patched.notificationPeriodReminder).toBe(true);
    expect(patched.notificationDailyLog).toBe(true);
  });

  it('round-trips symptoms and tags as JSON', () => {
    const log = day({
      date: parseIsoDate('2026-03-10'),
      symptoms: [
        { id: 'cramps', intensity: 'moderate' },
        { id: 'headache' },
      ],
      tags: ['travel', 'sick'],
      note: 'json',
    });
    repo.upsertDay(log);
    expect(repo.getDay(parseIsoDate('2026-03-10'))).toEqual(log);

    const tag: CustomTag = { id: 'travel', label: 'Travel', archived: false };
    repo.upsertTag(tag);
    repo.upsertTag({ id: 'travel', label: 'Trip', archived: true });
    expect(repo.listTags()).toEqual([{ id: 'travel', label: 'Trip', archived: true }]);
  });

  it('replaceAll swaps meta, days, and tags', () => {
    repo.upsertDay(day({ date: parseIsoDate('2026-01-01'), flow: 'heavy' }));
    repo.upsertTag({ id: 'old', label: 'Old', archived: false });
    repo.setMeta({ typicalCycleLength: 35 });

    const meta: Meta = {
      schemaVersion: SCHEMA_VERSION,
      createdAt: '2025-01-01T00:00:00.000Z',
      typicalCycleLength: 26,
      typicalPeriodLength: 4,
      lastPeriodOnboarding: parseIsoDate('2025-12-20'),
      omitIntercourseFromPdf: true,
      visibleSymptomIds: ['bloating'],
      notificationPeriodReminder: true,
      notificationDailyLog: false,
    };
    const days: DayLog[] = [
      day({ date: parseIsoDate('2026-04-01'), flow: 'spotting', note: 'kept' }),
      day({
        date: parseIsoDate('2026-04-02'),
        flow: 'medium',
        symptoms: [{ id: 'fatigue', intensity: 'mild' }],
        tags: ['work'],
      }),
    ];
    const tags: CustomTag[] = [{ id: 'work', label: 'Work', archived: false }];

    repo.replaceAll({ meta, days, tags });

    expect(repo.getMeta()).toEqual(meta);
    expect(repo.getDay(parseIsoDate('2026-01-01'))).toBeNull();
    expect(repo.listDays(parseIsoDate('2026-01-01'), parseIsoDate('2026-12-31'))).toEqual(days);
    expect(repo.listTags()).toEqual(tags);
    expect(repo.exportAll()).toEqual({ meta, days, tags });
    expect([...repo.listFlowByDate().entries()]).toEqual([
      [parseIsoDate('2026-04-01'), 'spotting'],
      [parseIsoDate('2026-04-02'), 'medium'],
    ]);
  });
});
