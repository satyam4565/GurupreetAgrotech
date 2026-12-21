/**
 * Applies pending SQL migrations from prisma/migrations to the SQLite database
 * in DATABASE_URL. It records applied migrations in Prisma's own
 * `_prisma_migrations` table (same columns and checksum), so `prisma migrate
 * deploy` can take over later without trying to re-apply them.
 *
 * Use this where Prisma's native schema engine cannot be downloaded.
 * For PostgreSQL always use `npx prisma migrate deploy`.
 */
import Database from "better-sqlite3";
import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { loadEnv } from "./load-env";

loadEnv();

const url = process.env.DATABASE_URL ?? "file:./data/dev.db";
if (!url.startsWith("file:")) {
  console.error(
    `DATABASE_URL is not a SQLite URL (${url.split(":")[0]}). Use \`npx prisma migrate deploy\` for PostgreSQL.`,
  );
  process.exit(1);
}
const dbFile = path.resolve(process.cwd(), url.slice("file:".length));
mkdirSync(path.dirname(dbFile), { recursive: true });
const db = new Database(dbFile);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
    "id"                    TEXT PRIMARY KEY NOT NULL,
    "checksum"              TEXT NOT NULL,
    "finished_at"           DATETIME,
    "migration_name"        TEXT NOT NULL,
    "logs"                  TEXT,
    "rolled_back_at"        DATETIME,
    "started_at"            DATETIME NOT NULL DEFAULT current_timestamp,
    "applied_steps_count"   INTEGER UNSIGNED NOT NULL DEFAULT 0
);`);

const dir = path.resolve(process.cwd(), "prisma/migrations");
const names = existsSync(dir)
  ? readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && /^\d{14}_/.test(d.name))
      .map((d) => d.name)
      .sort()
  : [];

const applied = new Set(
  (
    db
      .prepare(`SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`)
      .all() as { migration_name: string }[]
  ).map((r) => r.migration_name),
);

let count = 0;
for (const name of names) {
  if (applied.has(name)) continue;
  const sql = readFileSync(path.join(dir, name, "migration.sql"), "utf8");
  const checksum = createHash("sha256").update(sql).digest("hex");
  const run = db.transaction(() => {
    db.exec(sql);
    db.prepare(
      `INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, applied_steps_count)
       VALUES (?, ?, CURRENT_TIMESTAMP, ?, 1)`,
    ).run(randomUUID(), checksum, name);
  });
  run();
  console.log(`Applied ${name}`);
  count++;
}
console.log(count ? `Done. ${count} migration(s) applied to ${path.relative(process.cwd(), dbFile)}.` : "Database is up to date.");
db.close();
