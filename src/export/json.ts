import type { CustomTag, DayLog, Meta } from '../domain/types';
import type { CycleRepo } from '../storage/repo';

export const BACKUP_FORMAT = 'cycle-tracker-backup';
export const BACKUP_VERSION = 1;

export type BackupFile = {
  format: 'cycle-tracker-backup';
  version: 1;
  exportedAt: string;
  meta: Meta;
  days: DayLog[];
  tags: CustomTag[];
};

type BackupPayload = CycleRepo['exportAll'] extends () => infer R ? R : never;

export function serializeBackup(data: BackupPayload): string {
  const backup: BackupFile = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    meta: data.meta,
    days: data.days,
    tags: data.tags,
  };
  return JSON.stringify(backup, null, 2);
}

export function parseBackup(json: string): BackupFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('Invalid backup JSON');
  }
  if (!isRecord(parsed) || parsed.format !== BACKUP_FORMAT) {
    throw new Error('Unsupported backup format');
  }
  if (parsed.version !== BACKUP_VERSION) {
    throw new Error('Unsupported backup version');
  }
  if (
    typeof parsed.exportedAt !== 'string' ||
    !isRecord(parsed.meta) ||
    !Array.isArray(parsed.days) ||
    !Array.isArray(parsed.tags)
  ) {
    throw new Error('Invalid backup JSON');
  }
  return parsed as BackupFile;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
