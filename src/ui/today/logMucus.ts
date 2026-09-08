import type { DayLog, IsoDate } from '../../domain/types';
import type { CycleRepo } from '../../storage/repo';
import { emptyDay } from './logFlow';

/** Merge-upsert: change only mucus (null = Clear / not recorded); preserve other fields. */
export function logMucus(
  repo: CycleRepo,
  date: IsoDate,
  mucus: DayLog['mucus'],
  now?: string,
): DayLog {
  const existing = repo.getDay(date);
  const updatedAt = now ?? new Date().toISOString();
  const next: DayLog = {
    ...(existing ?? emptyDay(date, updatedAt)),
    date,
    mucus,
    updatedAt,
  };
  repo.upsertDay(next);
  return next;
}
