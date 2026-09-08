import type { CustomTag, DayLog, IsoDate } from '../../domain/types';
import type { CycleRepo } from '../../storage/repo';
import { emptyDay } from './logFlow';

/** Merge-upsert: replace tag labels only; preserve other day fields. */
export function logTags(
  repo: CycleRepo,
  date: IsoDate,
  tags: string[],
  now?: string,
): DayLog {
  const existing = repo.getDay(date);
  const updatedAt = now ?? new Date().toISOString();
  const next: DayLog = {
    ...(existing ?? emptyDay(date, updatedAt)),
    date,
    tags,
    updatedAt,
  };
  repo.upsertDay(next);
  return next;
}

function slugId(label: string): string {
  const slug = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return slug.length > 0 ? slug : `tag_${Date.now()}`;
}

/** Find by label (case-insensitive) or insert a new non-archived custom_tag. */
export function ensureCustomTag(repo: CycleRepo, label: string): CustomTag {
  const trimmed = label.trim();
  const existing = repo
    .listTags()
    .find((t) => t.label.toLowerCase() === trimmed.toLowerCase());
  if (existing != null) return existing;

  let id = slugId(trimmed);
  const taken = new Set(repo.listTags().map((t) => t.id));
  if (taken.has(id)) {
    let n = 2;
    while (taken.has(`${id}_${n}`)) n += 1;
    id = `${id}_${n}`;
  }
  const tag: CustomTag = { id, label: trimmed, archived: false };
  repo.upsertTag(tag);
  return tag;
}
