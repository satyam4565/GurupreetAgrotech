/** Shared helpers for list queries. */

const IS_POSTGRES = /^postgres(ql)?:/.test(process.env.DATABASE_URL ?? "");

/**
 * Case-insensitive "contains" filter. SQLite's LIKE is already
 * case-insensitive for ASCII; PostgreSQL needs mode: "insensitive".
 */
export function like(value: string): { contains: string } {
  return { contains: value, ...(IS_POSTGRES ? { mode: "insensitive" } : {}) } as { contains: string };
}

export type Paged<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

export function paged<T>(items: T[], total: number, page: number, pageSize: number): Paged<T> {
  return { items, total, page, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

export function clampPage(raw: string | number | undefined, fallback = 1): number {
  const n = typeof raw === "number" ? raw : parseInt(raw ?? "", 10);
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 10_000) : fallback;
}
