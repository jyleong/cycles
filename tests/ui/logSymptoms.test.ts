import { describe, it, expect, beforeEach } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import type { DayLog } from '../../src/domain/types';
import { openMemoryDb } from '../../src/storage/sqlite';
import type { CycleRepo } from '../../src/storage/repo';
import { logSymptoms } from '../../src/ui/today/logSymptoms';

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

describe('logSymptoms', () => {
  let repo: CycleRepo;

  beforeEach(async () => {
    ({ repo } = await openMemoryDb());
  });

  it('creates a day with pain (intensity) and mood (no intensity)', () => {
    const date = parseIsoDate('2026-03-08');
    const symptoms = [
      { id: 'cramps', intensity: 'moderate' as const },
      { id: 'irritable' },
    ];
    const saved = logSymptoms(repo, date, symptoms, '2026-03-08T10:00:00.000Z');
    expect(saved).toEqual(
      day({
        date,
        symptoms,
        updatedAt: '2026-03-08T10:00:00.000Z',
      }),
    );
    expect(repo.getDay(date)).toEqual(saved);
  });

  it('replaces symptoms while preserving flow, mucus, intercourse, tags, note', () => {
    const date = parseIsoDate('2026-03-08');
    repo.upsertDay(
      day({
        date,
        flow: 'medium',
        mucus: 'egg_white',
        intercourse: 1,
        intercourseProtection: 'none',
        symptoms: [{ id: 'headache', intensity: 'mild' }],
        tags: ['travel'],
        note: 'keep me',
        updatedAt: '2026-03-07T00:00:00.000Z',
      }),
    );
    expect(
      logSymptoms(
        repo,
        date,
        [
          { id: 'cramps', intensity: 'severe' },
          { id: 'happy' },
        ],
        '2026-03-08T11:00:00.000Z',
      ),
    ).toEqual(
      day({
        date,
        flow: 'medium',
        mucus: 'egg_white',
        intercourse: 1,
        intercourseProtection: 'none',
        symptoms: [
          { id: 'cramps', intensity: 'severe' },
          { id: 'happy' },
        ],
        tags: ['travel'],
        note: 'keep me',
        updatedAt: '2026-03-08T11:00:00.000Z',
      }),
    );
  });

  it('clears symptoms to empty array without wiping other fields', () => {
    const date = parseIsoDate('2026-03-09');
    repo.upsertDay(
      day({
        date,
        flow: 'light',
        symptoms: [{ id: 'bloating', intensity: 'moderate' }, { id: 'sad' }],
        note: 'still here',
      }),
    );
    expect(logSymptoms(repo, date, [], '2026-03-09T12:00:00.000Z')).toEqual(
      day({
        date,
        flow: 'light',
        symptoms: [],
        note: 'still here',
        updatedAt: '2026-03-09T12:00:00.000Z',
      }),
    );
  });
});
