import { describe, it, expect, beforeEach } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import type { DayLog } from '../../src/domain/types';
import { openMemoryDb } from '../../src/storage/sqlite';
import type { CycleRepo } from '../../src/storage/repo';
import { logNote } from '../../src/ui/today/logNote';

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

describe('logNote', () => {
  let repo: CycleRepo;

  beforeEach(async () => {
    ({ repo } = await openMemoryDb());
  });

  it('creates a day with only the note set', () => {
    const date = parseIsoDate('2026-03-08');
    const saved = logNote(repo, date, 'hello', '2026-03-08T10:00:00.000Z');
    expect(saved).toEqual(
      day({
        date,
        note: 'hello',
        updatedAt: '2026-03-08T10:00:00.000Z',
      }),
    );
    expect(repo.getDay(date)).toEqual(saved);
  });

  it('updates note only; preserves flow, mucus, symptoms, tags', () => {
    const date = parseIsoDate('2026-03-08');
    repo.upsertDay(
      day({
        date,
        flow: 'heavy',
        mucus: 'creamy',
        symptoms: [{ id: 'cramps', intensity: 'mild' }],
        tags: ['work'],
        note: 'old',
        updatedAt: '2026-03-07T00:00:00.000Z',
      }),
    );
    expect(logNote(repo, date, 'new note', '2026-03-08T11:00:00.000Z')).toEqual(
      day({
        date,
        flow: 'heavy',
        mucus: 'creamy',
        symptoms: [{ id: 'cramps', intensity: 'mild' }],
        tags: ['work'],
        note: 'new note',
        updatedAt: '2026-03-08T11:00:00.000Z',
      }),
    );
  });

  it('allows clearing the note to empty string', () => {
    const date = parseIsoDate('2026-03-09');
    repo.upsertDay(day({ date, note: 'something', flow: 'light' }));
    expect(logNote(repo, date, '', '2026-03-09T12:00:00.000Z')).toEqual(
      day({
        date,
        flow: 'light',
        note: '',
        updatedAt: '2026-03-09T12:00:00.000Z',
      }),
    );
  });
});
