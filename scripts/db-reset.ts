/** Deletes the local SQLite database and uploaded files, then re-applies migrations. LOCAL DEVELOPMENT ONLY. */
import { rmSync } from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { loadEnv } from "./load-env";

loadEnv();
if (process.env.NODE_ENV === "production") {
  console.error("Refusing to reset in production.");
  process.exit(1);
}
const url = process.env.DATABASE_URL ?? "file:./data/dev.db";
if (!url.startsWith("file:")) {
  console.error("db:reset only works with the local SQLite database.");
  process.exit(1);
}
const file = path.resolve(process.cwd(), url.slice(5));
for (const f of [file, `${file}-wal`, `${file}-shm`]) rmSync(f, { force: true });
rmSync(path.resolve(process.cwd(), process.env.PRIVATE_UPLOAD_DIR ?? "./storage/private"), { recursive: true, force: true });
execSync("npx tsx scripts/db-migrate.ts", { stdio: "inherit" });
console.log("Local database and uploads reset.");
