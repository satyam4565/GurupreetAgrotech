import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

/**
 * Single shared Prisma client backed by PostgreSQL (including Prisma Postgres).
 */
function createClient() {
  const connectionString = process.env.DATABASE_URL;
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as { __prisma?: ReturnType<typeof createClient> };

export const db = globalForPrisma.__prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.__prisma = db;

export type Db = typeof db;
/** Transaction client type, for service functions that run inside db.$transaction. */
export type Tx = Parameters<Parameters<Db["$transaction"]>[0]>[0];
