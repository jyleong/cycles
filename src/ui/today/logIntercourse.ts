import type { DayLog, IsoDate } from '../../domain/types';
import type { CycleRepo } from '../../storage/repo';
import { emptyDay } from './logFlow';

export type IntercourseUpdate = Pick<
  DayLog,
  'intercourse' | 'intercourseProtection'
>;

/** Merge-upsert: change only intercourse fields; preserve flow, mucus, etc. */
export function logIntercourse(
  repo: CycleRepo,
  date: IsoDate,
  fields: IntercourseUpdate,
  now?: string,
): DayLog {
  const existing = repo.getDay(date);
  const updatedAt = now ?? new Date().toISOString();
  const next: DayLog = {
    ...(existing ?? emptyDay(date, updatedAt)),
    date,
    intercourse: fields.intercourse,
    intercourseProtection: fields.intercourseProtection,
    updatedAt,
  };
  repo.upsertDay(next);
  return next;
}
