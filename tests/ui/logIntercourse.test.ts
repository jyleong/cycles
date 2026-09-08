import { describe, it, expect, beforeEach } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import type { DayLog } from '../../src/domain/types';
import { openMemoryDb } from '../../src/storage/sqlite';
import type { CycleRepo } from '../../src/storage/repo';
import { logIntercourse } from '../../src/ui/today/logIntercourse';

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

describe('logIntercourse', () => {
  let repo: CycleRepo;

  beforeEach(async () => {
    ({ repo } = await openMemoryDb());
  });

  it('creates a day with yes defaults (1, none)', () => {
    const date = parseIsoDate('2026-03-08');
    const saved = logIntercourse(
      repo,
      date,
      { intercourse: 1, intercourseProtection: 'none' },
      '2026-03-08T10:00:00.000Z',
    );
    expect(saved).toEqual(
      day({
        date,
        intercourse: 1,
        intercourseProtection: 'none',
        updatedAt: '2026-03-08T10:00:00.000Z',
      }),
    );
    expect(repo.getDay(date)).toEqual(saved);
  });

  it('updates protection and count while preserving flow, mucus, and other fields', () => {
    const date = parseIsoDate('2026-03-08');
    repo.upsertDay(
      day({
        date,
        flow: 'medium',
        mucus: 'egg_white',
        mucusSensation: 'slippery',
        intercourse: 1,
        intercourseProtection: 'none',
        symptoms: [{ id: 'cramps', intensity: 'mild' }],
        tags: ['travel'],
        note: 'keep me',
        updatedAt: '2026-03-07T00:00:00.000Z',
      }),
    );
    expect(
      logIntercourse(
        repo,
        date,
        { intercourse: 2, intercourseProtection: 'condom' },
        '2026-03-08T11:00:00.000Z',
      ),
    ).toEqual(
      day({
        date,
        flow: 'medium',
        mucus: 'egg_white',
        mucusSensation: 'slippery',
        intercourse: 2,
        intercourseProtection: 'condom',
        symptoms: [{ id: 'cramps', intensity: 'mild' }],
        tags: ['travel'],
        note: 'keep me',
        updatedAt: '2026-03-08T11:00:00.000Z',
      }),
    );
  });

  it('toggle off clears intercourse and protection together', () => {
    const date = parseIsoDate('2026-03-09');
    repo.upsertDay(
      day({
        date,
        flow: 'light',
        intercourse: 2,
        intercourseProtection: 'other',
        note: 'still here',
      }),
    );
    expect(
      logIntercourse(
        repo,
        date,
        { intercourse: null, intercourseProtection: null },
        '2026-03-09T12:00:00.000Z',
      ),
    ).toEqual(
      day({
        date,
        flow: 'light',
        intercourse: null,
        intercourseProtection: null,
        note: 'still here',
        updatedAt: '2026-03-09T12:00:00.000Z',
      }),
    );
  });

  it('toggle off on a missing day inserts empty defaults with null intercourse fields', () => {
    const date = parseIsoDate('2026-03-10');
    expect(
      logIntercourse(
        repo,
        date,
        { intercourse: null, intercourseProtection: null },
        '2026-03-10T08:00:00.000Z',
      ),
    ).toEqual(
      day({
        date,
        intercourse: null,
        intercourseProtection: null,
        updatedAt: '2026-03-10T08:00:00.000Z',
      }),
    );
  });
});
