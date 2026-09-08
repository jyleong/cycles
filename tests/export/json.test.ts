import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import type { CustomTag, DayLog, Meta } from '../../src/domain/types';
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  parseBackup,
  serializeBackup,
} from '../../src/export/json';
import { openMemoryDb } from '../../src/storage/sqlite';

function samplePayload(): { meta: Meta; days: DayLog[]; tags: CustomTag[] } {
  return {
    meta: {
      schemaVersion: 1,
      createdAt: '2025-01-01T00:00:00.000Z',
      typicalCycleLength: 28,
      typicalPeriodLength: 5,
      lastPeriodOnboarding: parseIsoDate('2026-01-01'),
      omitIntercourseFromPdf: false,
      visibleSymptomIds: ['cramps'],
      notificationPeriodReminder: false,
      notificationDailyLog: false,
    },
    days: [
      {
        date: parseIsoDate('2026-01-01'),
        flow: 'medium',
        mucus: null,
        mucusSensation: null,
        intercourse: null,
        intercourseProtection: null,
        symptoms: [{ id: 'cramps', intensity: 'mild' }],
        tags: ['travel'],
        note: 'logged',
        updatedAt: '2026-01-01T12:00:00.000Z',
      },
    ],
    tags: [{ id: 'travel', label: 'Travel', archived: false }],
  };
}

function envelope(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: '2026-09-07T00:00:00.000Z',
    ...samplePayload(),
    ...overrides,
  };
}

describe('serializeBackup', () => {
  it('wraps exportAll data with format, version 1, and exportedAt', () => {
    const data = samplePayload();
    const parsed = JSON.parse(serializeBackup(data)) as Record<string, unknown>;
    expect(parsed.format).toBe('cycle-tracker-backup');
    expect(parsed.format).toBe(BACKUP_FORMAT);
    expect(parsed.version).toBe(1);
    expect(parsed.version).toBe(BACKUP_VERSION);
    expect(parsed.meta).toEqual(data.meta);
    expect(parsed.days).toEqual(data.days);
    expect(parsed.tags).toEqual(data.tags);
    expect(parsed.exportedAt).toMatch(/^\d{4}-\d{2}-\d{2}T.+/);
  });
});

describe('parseBackup', () => {
  it('round-trips serializeBackup', () => {
    const data = samplePayload();
    const backup = parseBackup(serializeBackup(data));
    expect(backup.format).toBe('cycle-tracker-backup');
    expect(backup.version).toBe(1);
    expect(backup.meta).toEqual(data.meta);
    expect(backup.days).toEqual(data.days);
    expect(backup.tags).toEqual(data.tags);
    expect(backup.exportedAt).toMatch(/^\d{4}-\d{2}-\d{2}T.+/);
  });

  it('rejects garbage', () => {
    expect(() => parseBackup('not json')).toThrow(/json/i);
    expect(() => parseBackup('{')).toThrow(/json/i);
    expect(() => parseBackup('')).toThrow(/json/i);
  });

  it('rejects wrong format', () => {
    expect(() => parseBackup(JSON.stringify(envelope({ format: 'other-app-backup' })))).toThrow(
      /format/i,
    );
    expect(() => parseBackup(JSON.stringify(envelope({ format: undefined })))).toThrow(/format/i);
    expect(() => parseBackup(JSON.stringify(['cycle-tracker-backup']))).toThrow(/format/i);
  });

  it('rejects wrong version', () => {
    expect(() => parseBackup(JSON.stringify(envelope({ version: 2 })))).toThrow(/version/i);
    expect(() => parseBackup(JSON.stringify(envelope({ version: 0 })))).toThrow(/version/i);
    expect(() => parseBackup(JSON.stringify(envelope({ version: '1' })))).toThrow(/version/i);
  });

  it('feeds parseBackup into replaceAll', async () => {
    const { repo: source } = await openMemoryDb();
    const data = samplePayload();
    source.replaceAll(data);
    const backup = parseBackup(serializeBackup(source.exportAll()));
    const { repo: dest } = await openMemoryDb();
    dest.replaceAll({ meta: backup.meta, days: backup.days, tags: backup.tags });
    expect(dest.exportAll()).toEqual(data);
  });
});
