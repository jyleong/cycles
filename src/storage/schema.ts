import type { SqlJsDatabase } from './repo';

export const SCHEMA_VERSION = 1;

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  schema_version INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  typical_cycle_length INTEGER NOT NULL,
  typical_period_length INTEGER NOT NULL,
  last_period_onboarding TEXT,
  omit_intercourse_from_pdf INTEGER NOT NULL DEFAULT 0,
  visible_symptom_ids TEXT,
  notification_period_reminder INTEGER NOT NULL DEFAULT 0,
  notification_daily_log INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS day_log (
  date TEXT PRIMARY KEY,
  flow TEXT,
  mucus TEXT,
  mucus_sensation TEXT,
  intercourse INTEGER,
  intercourse_protection TEXT,
  symptoms TEXT NOT NULL DEFAULT '[]',
  tags TEXT NOT NULL DEFAULT '[]',
  note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_tag (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  archived INTEGER NOT NULL DEFAULT 0
);
`;

export function applySchema(db: SqlJsDatabase): void {
  db.run(SCHEMA_SQL);
  const count = db.exec('SELECT COUNT(*) FROM meta');
  const n = Number(count[0]?.values[0]?.[0] ?? 0);
  if (n > 0) return;
  db.run(
    `INSERT INTO meta (
      id, schema_version, created_at, typical_cycle_length, typical_period_length,
      last_period_onboarding, omit_intercourse_from_pdf, visible_symptom_ids,
      notification_period_reminder, notification_daily_log
    ) VALUES (1, ?, ?, 28, 5, NULL, 0, NULL, 0, 0)`,
    [SCHEMA_VERSION, new Date().toISOString()],
  );
}
