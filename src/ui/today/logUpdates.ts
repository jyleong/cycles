import type { DayLog, Flow, IsoDate, CustomTag } from '../../domain/types';
import type { CycleRepo } from '../../storage/repo';



export type IntercourseUpdate = Pick<
  DayLog,
  'intercourse' | 'intercourseProtection'
>;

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

