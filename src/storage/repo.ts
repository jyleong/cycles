import { parseIsoDate } from '../domain/dates';
import type { CustomTag, DayLog, Flow, IsoDate, Meta } from '../domain/types';

export type SqlValue = string | number | null | Uint8Array | boolean;
export type SqlBindParams = SqlValue[] | Record<string, SqlValue>;

export type SqlJsDatabase = {
  run(sql: string, params?: SqlBindParams): unknown;
  exec(sql: string, params?: SqlBindParams): Array<{ columns: string[]; values: SqlValue[][] }>;
  prepare(sql: string, params?: SqlBindParams): {
    bind(values?: SqlBindParams): boolean;
    step(): boolean;
    getAsObject(params?: SqlBindParams): Record<string, SqlValue>;
    free(): boolean;
  };
};

export type CycleRepo = {
  getMeta(): Meta;
  setMeta(patch: Partial<Omit<Meta, 'schemaVersion' | 'createdAt'>>): void;
  getDay(date: IsoDate): DayLog | null;
  upsertDay(log: DayLog): void;
  deleteDay(date: IsoDate): void;
  listDays(from: IsoDate, to: IsoDate): DayLog[];
  listFlowByDate(): Map<IsoDate, Flow>;
  listTags(): CustomTag[];
  upsertTag(tag: CustomTag): void;
  exportAll(): { meta: Meta; days: DayLog[]; tags: CustomTag[] };
  replaceAll(data: { meta: Meta; days: DayLog[]; tags: CustomTag[] }): void;
};

function all(
  db: SqlJsDatabase,
  sql: string,
  params?: SqlBindParams,
): Array<Record<string, SqlValue>> {
  const stmt = db.prepare(sql);
  try {
    if (params !== undefined) stmt.bind(params);
    const rows: Array<Record<string, SqlValue>> = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    return rows;
  } finally {
    stmt.free();
  }
}

function one(
  db: SqlJsDatabase,
  sql: string,
  params?: SqlBindParams,
): Record<string, SqlValue> | null {
  return all(db, sql, params)[0] ?? null;
}

function asString(value: SqlValue | undefined): string {
  if (typeof value !== 'string') {
    throw new Error(`expected string, got ${String(value)}`);
  }
  return value;
}

function asNumber(value: SqlValue | undefined): number {
  if (typeof value !== 'number') {
    throw new Error(`expected number, got ${String(value)}`);
  }
  return value;
}

function asBool(value: SqlValue | undefined): boolean {
  return value === 1 || value === true;
}

function parseJson<T>(value: SqlValue | undefined, fallback: T): T {
  if (value == null || value === '') return fallback;
  if (typeof value !== 'string') {
    throw new Error('expected JSON string');
  }
  return JSON.parse(value) as T;
}

function jsonText(value: unknown): string {
  return JSON.stringify(value);
}

function boolInt(value: boolean): number {
  return value ? 1 : 0;
}

function rowToDay(row: Record<string, SqlValue>): DayLog {
  return {
    date: parseIsoDate(asString(row.date)),
    flow: row.flow == null ? null : (asString(row.flow) as Flow),
    mucus: row.mucus == null ? null : (asString(row.mucus) as DayLog['mucus']),
    mucusSensation:
      row.mucus_sensation == null
        ? null
        : (asString(row.mucus_sensation) as DayLog['mucusSensation']),
    intercourse: row.intercourse == null ? null : asNumber(row.intercourse),
    intercourseProtection:
      row.intercourse_protection == null
        ? null
        : (asString(row.intercourse_protection) as DayLog['intercourseProtection']),
    symptoms: parseJson(row.symptoms, []),
    tags: parseJson(row.tags, []),
    note: row.note == null ? '' : asString(row.note),
    updatedAt: asString(row.updated_at),
  };
}

function rowToMeta(row: Record<string, SqlValue>): Meta {
  return {
    schemaVersion: asNumber(row.schema_version),
    createdAt: asString(row.created_at),
    typicalCycleLength: asNumber(row.typical_cycle_length),
    typicalPeriodLength: asNumber(row.typical_period_length),
    lastPeriodOnboarding:
      row.last_period_onboarding == null
        ? null
        : parseIsoDate(asString(row.last_period_onboarding)),
    omitIntercourseFromPdf: asBool(row.omit_intercourse_from_pdf),
    visibleSymptomIds:
      row.visible_symptom_ids == null ? null : parseJson<string[]>(row.visible_symptom_ids, []),
    notificationPeriodReminder: asBool(row.notification_period_reminder),
    notificationDailyLog: asBool(row.notification_daily_log),
  };
}

function rowToTag(row: Record<string, SqlValue>): CustomTag {
  return {
    id: asString(row.id),
    label: asString(row.label),
    archived: asBool(row.archived),
  };
}

function insertDay(db: SqlJsDatabase, log: DayLog): void {
  db.run(
    `INSERT INTO day_log (
      date, flow, mucus, mucus_sensation, intercourse, intercourse_protection,
      symptoms, tags, note, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(date) DO UPDATE SET
      flow = excluded.flow,
      mucus = excluded.mucus,
      mucus_sensation = excluded.mucus_sensation,
      intercourse = excluded.intercourse,
      intercourse_protection = excluded.intercourse_protection,
      symptoms = excluded.symptoms,
      tags = excluded.tags,
      note = excluded.note,
      updated_at = excluded.updated_at`,
    [
      log.date,
      log.flow,
      log.mucus,
      log.mucusSensation,
      log.intercourse,
      log.intercourseProtection,
      jsonText(log.symptoms),
      jsonText(log.tags),
      log.note,
      log.updatedAt,
    ],
  );
}

function insertTag(db: SqlJsDatabase, tag: CustomTag): void {
  db.run(
    `INSERT INTO custom_tag (id, label, archived) VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET label = excluded.label, archived = excluded.archived`,
    [tag.id, tag.label, boolInt(tag.archived)],
  );
}

function insertMeta(db: SqlJsDatabase, meta: Meta): void {
  db.run(
    `INSERT INTO meta (
      id, schema_version, created_at, typical_cycle_length, typical_period_length,
      last_period_onboarding, omit_intercourse_from_pdf, visible_symptom_ids,
      notification_period_reminder, notification_daily_log
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      meta.schemaVersion,
      meta.createdAt,
      meta.typicalCycleLength,
      meta.typicalPeriodLength,
      meta.lastPeriodOnboarding,
      boolInt(meta.omitIntercourseFromPdf),
      meta.visibleSymptomIds == null ? null : jsonText(meta.visibleSymptomIds),
      boolInt(meta.notificationPeriodReminder),
      boolInt(meta.notificationDailyLog),
    ],
  );
}

export function createRepo(db: SqlJsDatabase): CycleRepo {
  const repo: CycleRepo = {
    getMeta() {
      const row = one(db, 'SELECT * FROM meta WHERE id = 1');
      if (!row) throw new Error('meta row missing');
      return rowToMeta(row);
    },

    setMeta(patch) {
      const assignments: string[] = [];
      const values: SqlValue[] = [];
      if (patch.typicalCycleLength !== undefined) {
        assignments.push('typical_cycle_length = ?');
        values.push(patch.typicalCycleLength);
      }
      if (patch.typicalPeriodLength !== undefined) {
        assignments.push('typical_period_length = ?');
        values.push(patch.typicalPeriodLength);
      }
      if (patch.lastPeriodOnboarding !== undefined) {
        assignments.push('last_period_onboarding = ?');
        values.push(patch.lastPeriodOnboarding);
      }
      if (patch.omitIntercourseFromPdf !== undefined) {
        assignments.push('omit_intercourse_from_pdf = ?');
        values.push(boolInt(patch.omitIntercourseFromPdf));
      }
      if (patch.visibleSymptomIds !== undefined) {
        assignments.push('visible_symptom_ids = ?');
        values.push(
          patch.visibleSymptomIds == null ? null : jsonText(patch.visibleSymptomIds),
        );
      }
      if (patch.notificationPeriodReminder !== undefined) {
        assignments.push('notification_period_reminder = ?');
        values.push(boolInt(patch.notificationPeriodReminder));
      }
      if (patch.notificationDailyLog !== undefined) {
        assignments.push('notification_daily_log = ?');
        values.push(boolInt(patch.notificationDailyLog));
      }
      if (assignments.length === 0) return;
      db.run(`UPDATE meta SET ${assignments.join(', ')} WHERE id = 1`, values);
    },

    getDay(date) {
      const row = one(db, 'SELECT * FROM day_log WHERE date = ?', [date]);
      return row ? rowToDay(row) : null;
    },

    upsertDay(log) {
      insertDay(db, log);
    },

    deleteDay(date) {
      db.run('DELETE FROM day_log WHERE date = ?', [date]);
    },

    listDays(from, to) {
      return all(
        db,
        'SELECT * FROM day_log WHERE date >= ? AND date <= ? ORDER BY date',
        [from, to],
      ).map(rowToDay);
    },

    listFlowByDate() {
      const map = new Map<IsoDate, Flow>();
      for (const row of all(
        db,
        'SELECT date, flow FROM day_log WHERE flow IS NOT NULL ORDER BY date',
      )) {
        map.set(parseIsoDate(asString(row.date)), asString(row.flow) as Flow);
      }
      return map;
    },

    listTags() {
      return all(db, 'SELECT * FROM custom_tag ORDER BY id').map(rowToTag);
    },

    upsertTag(tag) {
      insertTag(db, tag);
    },

    exportAll() {
      return {
        meta: repo.getMeta(),
        days: all(db, 'SELECT * FROM day_log ORDER BY date').map(rowToDay),
        tags: repo.listTags(),
      };
    },

    replaceAll(data) {
      db.run('BEGIN');
      try {
        db.run('DELETE FROM day_log');
        db.run('DELETE FROM custom_tag');
        db.run('DELETE FROM meta');
        insertMeta(db, data.meta);
        for (const log of data.days) insertDay(db, log);
        for (const tag of data.tags) insertTag(db, tag);
        db.run('COMMIT');
      } catch (err) {
        db.run('ROLLBACK');
        throw err;
      }
    },
  };
  return repo;
}
