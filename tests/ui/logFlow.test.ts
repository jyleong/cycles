import { describe, it, expect, beforeEach } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import type { DayLog } from '../../src/domain/types';
import { openMemoryDb } from '../../src/storage/sqlite';
import type { CycleRepo } from '../../src/storage/repo';
import { logFlow } from '../../src/ui/today/logFlow';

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

describe('logFlow', () => {
  let repo: CycleRepo;

  beforeEach(async () => {
    ({ repo } = await openMemoryDb());
  });

  it('creates a day with empty defaults and the chosen flow', () => {
    const date = parseIsoDate('2026-03-08');
    const saved = logFlow(repo, date, 'medium', '2026-03-08T10:00:00.000Z');
    expect(saved).toEqual(
      day({
        date,
        flow: 'medium',
        updatedAt: '2026-03-08T10:00:00.000Z',
      }),
    );
    expect(repo.getDay(date)).toEqual(saved);
  });

  it('preserves mucus, intercourse, symptoms, tags, and note when updating flow', () => {
    const date = parseIsoDate('2026-03-08');
    repo.upsertDay(
      day({
        date,
        flow: 'spotting',
        mucus: 'creamy',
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
      logFlow(repo, date, 'heavy', '2026-03-08T11:00:00.000Z'),
    ).toEqual(
      day({
        date,
        flow: 'heavy',
        mucus: 'creamy',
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

  it('Clear sets flow null and still preserves other fields', () => {
    const date = parseIsoDate('2026-03-09');
    repo.upsertDay(
      day({
        date,
        flow: 'light',
        mucus: 'sticky',
        note: 'symptom-only after clear',
      }),
    );
    expect(logFlow(repo, date, null, '2026-03-09T12:00:00.000Z')).toEqual(
      day({
        date,
        flow: null,
        mucus: 'sticky',
        note: 'symptom-only after clear',
        updatedAt: '2026-03-09T12:00:00.000Z',
      }),
    );
  });

  it('Clear on a missing day inserts empty defaults with null flow', () => {
    const date = parseIsoDate('2026-03-10');
    expect(logFlow(repo, date, null, '2026-03-10T08:00:00.000Z')).toEqual(
      day({ date, flow: null, updatedAt: '2026-03-10T08:00:00.000Z' }),
    );
  });
});
