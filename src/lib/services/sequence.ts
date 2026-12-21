import { randomInt } from "node:crypto";
import type { Tx } from "@/lib/db";
import { toIstDateString } from "@/lib/dates";

/** Atomically increments and returns a named counter. Run inside a transaction. */
export async function nextSequence(tx: Tx, key: string): Promise<number> {
  const row = await tx.counter.upsert({
    where: { key },
    create: { key, value: 1 },
    update: { value: { increment: 1 } },
  });
  return row.value;
}

const year = (now: Date) => toIstDateString(now).slice(0, 4);

/** GA-REQ-2026-000042 */
export async function nextRequestReference(tx: Tx, now = new Date()): Promise<string> {
  const y = year(now);
  const n = await nextSequence(tx, `request-${y}`);
  return `GA-REQ-${y}-${String(n).padStart(6, "0")}`;
}

// Unambiguous alphabet (no 0/O, 1/I/L) for the human-checkable suffix.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function randomSuffix(len = 4): string {
  let s = "";
  for (let i = 0; i < len; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

/** GA-AUTH-2026-000042-K7QF — the random suffix makes numbers non-enumerable. */
export async function nextAuthorizationNumber(tx: Tx, now = new Date()): Promise<string> {
  const y = year(now);
  const n = await nextSequence(tx, `authorization-${y}`);
  return `GA-AUTH-${y}-${String(n).padStart(6, "0")}-${randomSuffix()}`;
}
