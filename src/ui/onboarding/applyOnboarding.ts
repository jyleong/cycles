import type { IsoDate } from '../../domain/types';
import type { CycleRepo } from '../../storage/repo';
import { emptyDay } from '../today/logUpdates';

export function applyOnboarding(
  repo: CycleRepo,
  input: {
    lastPeriodOnboarding: IsoDate;
    typicalCycleLength: number;
    typicalPeriodLength: number;
    now?: string;
  },
): void {
  repo.setMeta({
    lastPeriodOnboarding: input.lastPeriodOnboarding,
    typicalCycleLength: input.typicalCycleLength,
    typicalPeriodLength: input.typicalPeriodLength,
  });
  const existing = repo.getDay(input.lastPeriodOnboarding);
  if (existing?.flow != null) return;
  const updatedAt = input.now ?? new Date().toISOString();
  repo.upsertDay({
    ...(existing ?? emptyDay(input.lastPeriodOnboarding, updatedAt)),
    date: input.lastPeriodOnboarding,
    flow: 'medium',
    updatedAt,
  });
}
