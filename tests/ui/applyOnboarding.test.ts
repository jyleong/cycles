import { describe, it, expect, beforeEach } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import type { DayLog } from '../../src/domain/types';
import { openMemoryDb } from '../../src/storage/sqlite';
import type { CycleRepo } from '../../src/storage/repo';
import { applyOnboarding } from '../../src/ui/onboarding/applyOnboarding';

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

describe('applyOnboarding', () => {
  let repo: CycleRepo;

  beforeEach(async () => {
    ({ repo } = await openMemoryDb());
  });

  it('stores meta and a medium flow day when none exists', () => {
    const date = parseIsoDate('2026-02-01');
    applyOnboarding(repo, {
      lastPeriodOnboarding: date,
      typicalCycleLength: 30,
      typicalPeriodLength: 6,
      now: '2026-03-08T10:00:00.000Z',
    });

    expect(repo.getMeta()).toMatchObject({
      lastPeriodOnboarding: date,
      typicalCycleLength: 30,
      typicalPeriodLength: 6,
    });
    expect(repo.getDay(date)).toEqual(
      day({
        date,
        flow: 'medium',
        updatedAt: '2026-03-08T10:00:00.000Z',
      }),
    );
  });

  it('does not invent later bleed days', () => {
    const date = parseIsoDate('2026-02-01');
    applyOnboarding(repo, {
      lastPeriodOnboarding: date,
      typicalCycleLength: 28,
      typicalPeriodLength: 5,
    });
    expect(repo.listDays(parseIsoDate('2026-02-01'), parseIsoDate('2026-02-10'))).toHaveLength(1);
  });

  it('fills medium flow on an existing day that has no flow, preserving other fields', () => {
    const date = parseIsoDate('2026-02-01');
    repo.upsertDay(
      day({
        date,
        mucus: 'sticky',
        note: 'keep me',
        tags: ['travel'],
      }),
    );
    applyOnboarding(repo, {
      lastPeriodOnboarding: date,
      typicalCycleLength: 28,
      typicalPeriodLength: 5,
      now: '2026-03-08T10:00:00.000Z',
    });
    expect(repo.getDay(date)).toEqual(
      day({
        date,
        flow: 'medium',
        mucus: 'sticky',
        note: 'keep me',
        tags: ['travel'],
        updatedAt: '2026-03-08T10:00:00.000Z',
      }),
    );
  });

  it('does not overwrite an existing flow', () => {
    const date = parseIsoDate('2026-02-01');
    const existing = day({ date, flow: 'heavy', note: 'already logged' });
    repo.upsertDay(existing);
    applyOnboarding(repo, {
      lastPeriodOnboarding: date,
      typicalCycleLength: 26,
      typicalPeriodLength: 4,
    });
    expect(repo.getDay(date)).toEqual(existing);
    expect(repo.getMeta().typicalCycleLength).toBe(26);
  });
});
