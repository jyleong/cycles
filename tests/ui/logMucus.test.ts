import { describe, it, expect, beforeEach } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import type { DayLog } from '../../src/domain/types';
import { openMemoryDb } from '../../src/storage/sqlite';
import type { CycleRepo } from '../../src/storage/repo';
import { logMucus } from '../../src/ui/today/logMucus';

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

describe('logMucus', () => {
  let repo: CycleRepo;

  beforeEach(async () => {
    ({ repo } = await openMemoryDb());
  });

  it('creates a day with empty defaults and the chosen mucus', () => {
    const date = parseIsoDate('2026-03-08');
    const saved = logMucus(repo, date, 'egg_white', '2026-03-08T10:00:00.000Z');
    expect(saved).toEqual(
      day({
        date,
        mucus: 'egg_white',
        updatedAt: '2026-03-08T10:00:00.000Z',
      }),
    );
    expect(repo.getDay(date)).toEqual(saved);
  });

  it('stores none for None/dry and preserves flow and other fields', () => {
    const date = parseIsoDate('2026-03-08');
    repo.upsertDay(
      day({
        date,
        flow: 'medium',
        mucus: 'sticky',
        mucusSensation: 'damp',
        intercourse: 1,
        intercourseProtection: 'condom',
        symptoms: [{ id: 'cramps', intensity: 'mild' }],
        tags: ['travel'],
        note: 'keep me',
        updatedAt: '2026-03-07T00:00:00.000Z',
      }),
    );
    expect(
      logMucus(repo, date, 'none', '2026-03-08T11:00:00.000Z'),
    ).toEqual(
      day({
        date,
        flow: 'medium',
        mucus: 'none',
        mucusSensation: 'damp',
        intercourse: 1,
        intercourseProtection: 'condom',
        symptoms: [{ id: 'cramps', intensity: 'mild' }],
        tags: ['travel'],
        note: 'keep me',
        updatedAt: '2026-03-08T11:00:00.000Z',
      }),
    );
  });

  it('Clear sets mucus null (not recorded) and still preserves other fields', () => {
    const date = parseIsoDate('2026-03-09');
    repo.upsertDay(
      day({
        date,
        flow: 'light',
        mucus: 'watery',
        note: 'symptom-only after clear',
      }),
    );
    expect(logMucus(repo, date, null, '2026-03-09T12:00:00.000Z')).toEqual(
      day({
        date,
        flow: 'light',
        mucus: null,
        note: 'symptom-only after clear',
        updatedAt: '2026-03-09T12:00:00.000Z',
      }),
    );
  });

  it('Clear on a missing day inserts empty defaults with null mucus', () => {
    const date = parseIsoDate('2026-03-10');
    expect(logMucus(repo, date, null, '2026-03-10T08:00:00.000Z')).toEqual(
      day({ date, mucus: null, updatedAt: '2026-03-10T08:00:00.000Z' }),
    );
  });
});
