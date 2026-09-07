import initSqlJs from 'sql.js';
import { createRepo, type CycleRepo, type SqlJsDatabase } from './repo';
import { SCHEMA_SQL, SCHEMA_VERSION } from './schema';

function wasmFile(file: string): string {
  return new URL(`../../node_modules/sql.js/dist/${file}`, import.meta.url).pathname;
}

function applySchema(db: SqlJsDatabase): void {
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

export async function openMemoryDb(): Promise<{ db: SqlJsDatabase; repo: CycleRepo }> {
  const SQL = await initSqlJs({ locateFile: wasmFile });
  const db = new SQL.Database();
  applySchema(db);
  return { db, repo: createRepo(db) };
}
