import type { DayLog, IsoDate } from '../../domain/types';
import type { CycleRepo } from '../../storage/repo';
import { emptyDay } from './logFlow';

/** Merge-upsert: replace symptoms only; preserve flow, mucus, tags, note, etc. */
export function logSymptoms(
  repo: CycleRepo,
  date: IsoDate,
  symptoms: DayLog['symptoms'],
  now?: string,
): DayLog {
  const existing = repo.getDay(date);
  const updatedAt = now ?? new Date().toISOString();
  const next: DayLog = {
    ...(existing ?? emptyDay(date, updatedAt)),
    date,
    symptoms,
    updatedAt,
  };
  repo.upsertDay(next);
  return next;
}
