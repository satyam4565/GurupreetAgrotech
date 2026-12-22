/** Shared helpers for list queries. */

/** Case-insensitive "contains" filter for PostgreSQL. */
export function like(value: string): { contains: string; mode: "insensitive" } {
  return { contains: value, mode: "insensitive" };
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
