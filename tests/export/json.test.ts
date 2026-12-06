import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import type { CustomTag, DayLog, Meta } from '../../src/domain/types';
import {
  DECRYPT_FAILED,
  ENCRYPTED_BACKUP_FORMAT,
  decryptBackup,
  encryptBackup,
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

function decodeBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

describe('encryptBackup', () => {
  it('round-trips through decryptBackup', async () => {
    const data = samplePayload();
    const backup = await decryptBackup(await encryptBackup(data, 'secret'), 'secret');
    expect(backup.meta).toEqual(data.meta);
    expect(backup.days).toEqual(data.days);
    expect(backup.tags).toEqual(data.tags);
  });

  it('writes the encrypted envelope', async () => {
    const parsed = JSON.parse(await encryptBackup(samplePayload(), 'secret')) as Record<
      string,
      unknown
    >;
    const encryption = parsed.encryption as Record<string, unknown>;
    expect(parsed.format).toBe('cycle-tracker-backup-encrypted');
    expect(parsed.format).toBe(ENCRYPTED_BACKUP_FORMAT);
    expect(parsed.version).toBe(1);
    expect(parsed.exportedAt).toMatch(/^\d{4}-\d{2}-\d{2}T.+/);
    expect(encryption.algorithm).toBe('aes-gcm');
    expect(decodeBase64(encryption.salt as string)).toHaveLength(32);
    expect(decodeBase64(encryption.iv as string)).toHaveLength(12);
    expect(typeof parsed.ciphertext).toBe('string');
    expect(parsed.meta).toBeUndefined();
    expect(parsed.days).toBeUndefined();
    expect(parsed.tags).toBeUndefined();
  });
});

describe('decryptBackup', () => {
  it('rejects a wrong password', async () => {
    const file = await encryptBackup(samplePayload(), 'secret');
    await expect(decryptBackup(file, 'other')).rejects.toThrow(DECRYPT_FAILED);
  });

  it('rejects a tampered ciphertext', async () => {
    const parsed = JSON.parse(await encryptBackup(samplePayload(), 'secret')) as {
      ciphertext: string;
    };
    const bytes = decodeBase64(parsed.ciphertext);
    bytes[0] ^= 0xff;
    parsed.ciphertext = btoa(String.fromCharCode(...bytes));
    await expect(decryptBackup(JSON.stringify(parsed), 'secret')).rejects.toThrow(DECRYPT_FAILED);
  });

  it('rejects a plaintext backup before decrypting', async () => {
    const plaintext = {
      format: 'cycle-tracker-backup',
      version: 1,
      exportedAt: '2026-09-07T00:00:00.000Z',
      ...samplePayload(),
    };
    await expect(decryptBackup(JSON.stringify(plaintext), 'secret')).rejects.toThrow(/format/i);
  });

  it('restores through replaceAll', async () => {
    const { repo: source } = await openMemoryDb();
    const data = samplePayload();
    source.replaceAll(data);
    const backup = await decryptBackup(await encryptBackup(source.exportAll(), 'secret'), 'secret');
    const { repo: dest } = await openMemoryDb();
    dest.replaceAll(backup);
    expect(dest.exportAll()).toEqual(data);
  });

  it('rejects garbage, a bad version, and a missing ciphertext', async () => {
    await expect(decryptBackup('not json', 'secret')).rejects.toThrow(/json/i);
    await expect(decryptBackup('{', 'secret')).rejects.toThrow(/json/i);
    await expect(decryptBackup('', 'secret')).rejects.toThrow(/json/i);

    const file = JSON.parse(await encryptBackup(samplePayload(), 'secret')) as Record<
      string,
      unknown
    >;
    await expect(decryptBackup(JSON.stringify({ ...file, version: 2 }), 'secret')).rejects.toThrow(
      /version/i,
    );
    await expect(decryptBackup(JSON.stringify({ ...file, version: 0 }), 'secret')).rejects.toThrow(
      /version/i,
    );
    await expect(
      decryptBackup(JSON.stringify({ ...file, version: '1' }), 'secret'),
    ).rejects.toThrow(/version/i);

    const { ciphertext: _ciphertext, ...missing } = file;
    await expect(decryptBackup(JSON.stringify(missing), 'secret')).rejects.toThrow(/json/i);
  });
});

