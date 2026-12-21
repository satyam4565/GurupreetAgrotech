import { db } from "@/lib/db";

/**
 * Database-backed fixed-window rate limiting, so limits hold across restarts
 * and multiple server instances.
 */

export type LimitState = { allowed: boolean; retryAfterSec: number };

/** True when the key has already used up its allowance in the current window. */
export async function isLimited(key: string, limit: number): Promise<LimitState> {
  const now = new Date();
  const bucket = await db.rateLimitBucket.findUnique({ where: { key } });
  if (!bucket || bucket.resetAt <= now || bucket.count < limit) {
    return { allowed: true, retryAfterSec: 0 };
  }
  return {
    allowed: false,
    retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt.getTime() - now.getTime()) / 1000)),
  };
}

/** Records one hit (e.g. a failed login). Starts a new window when needed. */
export async function recordHit(key: string, windowSec: number): Promise<void> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowSec * 1000);
  await db.$transaction(async (tx) => {
    const bucket = await tx.rateLimitBucket.findUnique({ where: { key } });
    if (!bucket || bucket.resetAt <= now) {
      await tx.rateLimitBucket.upsert({
        where: { key },
        create: { key, count: 1, resetAt },
        update: { count: 1, resetAt },
      });
    } else {
      await tx.rateLimitBucket.update({ where: { key }, data: { count: { increment: 1 } } });
    }
  });
}

export async function resetLimit(key: string): Promise<void> {
  await db.rateLimitBucket.deleteMany({ where: { key } });
}

/**
 * Checks and counts in one step — for endpoints where every call counts
 * (public forms, certificate lookups).
 */
export async function consume(key: string, limit: number, windowSec: number): Promise<LimitState> {
  const state = await isLimited(key, limit);
  if (!state.allowed) return state;
  await recordHit(key, windowSec);
  return { allowed: true, retryAfterSec: 0 };
}

export function waitMessage(state: LimitState): string {
  const mins = Math.ceil(state.retryAfterSec / 60);
  return `Too many attempts. Please try again in ${mins <= 1 ? "a minute" : `${mins} minutes`}.`;
}
