import { describe, it, expect, beforeEach } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import type { DayLog } from '../../src/domain/types';
import { openMemoryDb } from '../../src/storage/sqlite';
import type { CycleRepo } from '../../src/storage/repo';
import {
  ensureCustomTag,
  logFlow,
  logIntercourse,
  logMucus,
  logNote,
  logSymptoms,
  logTags,
} from '../../src/ui/today/logUpdates';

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

describe('logUpdates', () => {
  let repo: CycleRepo;

  beforeEach(async () => {
    ({ repo } = await openMemoryDb());
  });

  describe('logFlow', () => {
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

  describe('logMucus', () => {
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

  describe('logIntercourse', () => {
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

  describe('logNote', () => {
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

  describe('logSymptoms', () => {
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

  describe('logTags', () => {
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
});
