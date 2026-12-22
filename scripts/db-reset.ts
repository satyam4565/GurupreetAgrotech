/** Resets the PostgreSQL schema and uploaded files. LOCAL DEVELOPMENT ONLY. */
import { rmSync } from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { loadEnv } from "./load-env";

loadEnv();
if (process.env.NODE_ENV === "production") {
  console.error("Refusing to reset in production.");
  process.exit(1);
}
const url = process.env.DATABASE_URL;
if (!url || !/^postgres(ql)?:/.test(url)) {
  console.error("DATABASE_URL must be set to a PostgreSQL connection string.");
  process.exit(1);
}
rmSync(path.resolve(process.cwd(), process.env.PRIVATE_UPLOAD_DIR ?? "./storage/private"), { recursive: true, force: true });
execSync("npx prisma db push --force-reset", { stdio: "inherit" });
console.log("Database and uploads reset.");
