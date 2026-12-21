import { PrismaClient } from "@/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";

/**
 * Single shared Prisma client.
 *
 * SQLite is used for local development (DATABASE_URL="file:./data/dev.db").
 * A postgres:// URL switches to the PostgreSQL driver adapter. For PostgreSQL
 * the `provider` in prisma/schema.prisma must also be changed (see README).
 */
function createClient() {
  const url = process.env.DATABASE_URL ?? "file:./data/dev.db";
  const adapter = /^postgres(ql)?:/.test(url)
    ? new PrismaPg({ connectionString: url })
    : new PrismaBetterSqlite3({ url });
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as { __prisma?: ReturnType<typeof createClient> };

export const db = globalForPrisma.__prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.__prisma = db;

export type Db = typeof db;
/** Transaction client type, for service functions that run inside db.$transaction. */
export type Tx = Parameters<Parameters<Db["$transaction"]>[0]>[0];
