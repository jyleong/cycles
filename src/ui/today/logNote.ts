import type { DayLog, IsoDate } from '../../domain/types';
import type { CycleRepo } from '../../storage/repo';
import { emptyDay } from './logFlow';

/** Merge-upsert: change only note; preserve flow, mucus, symptoms, tags, etc. */
export function logNote(
  repo: CycleRepo,
  date: IsoDate,
  note: string,
  now?: string,
): DayLog {
  const existing = repo.getDay(date);
  const updatedAt = now ?? new Date().toISOString();
  const next: DayLog = {
    ...(existing ?? emptyDay(date, updatedAt)),
    date,
    note,
    updatedAt,
  };
  repo.upsertDay(next);
  return next;
}
