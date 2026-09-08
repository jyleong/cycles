import type { DayLog, Flow, IsoDate } from '../../domain/types';
import type { CycleRepo } from '../../storage/repo';

export function emptyDay(date: IsoDate, updatedAt: string): DayLog {
  return {
    date,
    flow: null,
    mucus: null,
    mucusSensation: null,
    intercourse: null,
    intercourseProtection: null,
    symptoms: [],
    tags: [],
    note: '',
    updatedAt,
  };
}

/** Merge-upsert: change only flow (null = Clear); preserve other fields. */
export function logFlow(
  repo: CycleRepo,
  date: IsoDate,
  flow: Flow | null,
  now?: string,
): DayLog {
  const existing = repo.getDay(date);
  const updatedAt = now ?? new Date().toISOString();
  const next: DayLog = {
    ...(existing ?? emptyDay(date, updatedAt)),
    date,
    flow,
    updatedAt,
  };
  repo.upsertDay(next);
  return next;
}
