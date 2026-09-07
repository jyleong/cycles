import initSqlJs from 'sql.js';
import { createRepo, type CycleRepo, type SqlJsDatabase } from './repo';
import { applySchema } from './schema';

function wasmFile(file: string): string {
  return new URL(`../../node_modules/sql.js/dist/${file}`, import.meta.url).pathname;
}

export async function openMemoryDb(): Promise<{ db: SqlJsDatabase; repo: CycleRepo }> {
  const SQL = await initSqlJs({ locateFile: wasmFile });
  const db = new SQL.Database();
  applySchema(db);
  return { db, repo: createRepo(db) };
}
