import { describe, it, expect, beforeEach } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import type { DayLog } from '../../src/domain/types';
import { openMemoryDb } from '../../src/storage/sqlite';
import type { CycleRepo } from '../../src/storage/repo';
import { ensureCustomTag, logTags } from '../../src/ui/today/logTags';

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

describe('logTags', () => {
  let repo: CycleRepo;

  beforeEach(async () => {
    ({ repo } = await openMemoryDb());
  });

  it('creates a day with tag labels', () => {
    const date = parseIsoDate('2026-03-08');
    const saved = logTags(repo, date, ['Travel'], '2026-03-08T10:00:00.000Z');
    expect(saved).toEqual(
      day({
        date,
        tags: ['Travel'],
        updatedAt: '2026-03-08T10:00:00.000Z',
      }),
    );
    expect(repo.getDay(date)).toEqual(saved);
  });

  it('replaces tags while preserving flow, symptoms, note', () => {
    const date = parseIsoDate('2026-03-08');
    repo.upsertDay(
      day({
        date,
        flow: 'medium',
        symptoms: [{ id: 'happy' }],
        tags: ['Old'],
        note: 'keep',
        updatedAt: '2026-03-07T00:00:00.000Z',
      }),
    );
    expect(
      logTags(repo, date, ['Travel', 'Work'], '2026-03-08T11:00:00.000Z'),
    ).toEqual(
      day({
        date,
        flow: 'medium',
        symptoms: [{ id: 'happy' }],
        tags: ['Travel', 'Work'],
        note: 'keep',
        updatedAt: '2026-03-08T11:00:00.000Z',
      }),
    );
  });
});

describe('ensureCustomTag', () => {
  let repo: CycleRepo;

  beforeEach(async () => {
    ({ repo } = await openMemoryDb());
  });

  it('creates a new non-archived custom_tag for an unknown label', () => {
    const tag = ensureCustomTag(repo, 'Travel');
    expect(tag.label).toBe('Travel');
    expect(tag.archived).toBe(false);
    expect(tag.id.length).toBeGreaterThan(0);
    expect(repo.listTags()).toEqual([tag]);
  });

  it('returns the existing tag when label matches case-insensitively', () => {
    repo.upsertTag({ id: 'travel', label: 'Travel', archived: false });
    const again = ensureCustomTag(repo, 'travel');
    expect(again).toEqual({ id: 'travel', label: 'Travel', archived: false });
    expect(repo.listTags()).toHaveLength(1);
  });

  it('does not un-archive an archived tag; still returns it for matching', () => {
    repo.upsertTag({ id: 'old', label: 'Old', archived: true });
    const found = ensureCustomTag(repo, 'Old');
    expect(found).toEqual({ id: 'old', label: 'Old', archived: true });
    expect(repo.listTags()).toEqual([found]);
  });
});
