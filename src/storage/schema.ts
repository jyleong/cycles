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
