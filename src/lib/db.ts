import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

/**
 * Optional building block: SQLite via node:sqlite (built into Node 22, no native dependency).
 * Delete this file if the app needs no database.
 *
 * - File: data/app.db (override with DB_FILE). On Fly the disk is ephemeral: the file is gone after a restart,
 *   so the demo data is seeded again on first use. Real persistence would need a Fly volume.
 * - Schema: SQL string below, applied on every start (use IF NOT EXISTS). Replace the example table.
 * - Seed: `seed()` runs when `SEED_TABLE` is empty, and again after `resetData()` (reset button, test run).
 * - Usage in a route: `const rows = db().prepare("SELECT * FROM notes").all();`
 * - Every table that holds personal data goes into the data table in the README.
 */
const FILE = process.env.DB_FILE ?? path.join(process.cwd(), "data", "app.db");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL
);
`;

/** Table whose emptiness triggers the seed. */
const SEED_TABLE = "notes";

function seed(database: DatabaseSync) {
  const insert = database.prepare("INSERT INTO notes (text, created_at) VALUES (?, ?)");
  insert.run("Example note from the seed", new Date().toISOString());
}

// Next.js dev reloads modules; keep one connection on globalThis.
const g = globalThis as unknown as { __db?: DatabaseSync };

export function db(): DatabaseSync {
  if (g.__db) return g.__db;
  mkdirSync(path.dirname(FILE), { recursive: true });
  const database = new DatabaseSync(FILE);
  database.exec("PRAGMA foreign_keys = ON;");
  database.exec(SCHEMA);
  const { n } = database.prepare(`SELECT COUNT(*) AS n FROM ${SEED_TABLE}`).get() as { n: number };
  if (n === 0) seed(database);
  g.__db = database;
  return database;
}

/** Empties every table and loads the seed again (reset button, start of a test run). */
export function resetData() {
  const database = db();
  const tables = database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all() as { name: string }[];
  database.exec("BEGIN");
  try {
    for (const { name } of tables) database.exec(`DELETE FROM "${name}"`);
    seed(database);
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
