/** Application time zone: every date shown to users is Asia/Kolkata (IST). */
export const APP_TZ = "Asia/Kolkata";
const IST_OFFSET_MIN = 330;

type DateInput = Date | string | number | null | undefined;

function toDate(d: DateInput): Date | null {
  if (d === null || d === undefined || d === "") return null;
  const date = d instanceof Date ? d : new Date(d);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(d: DateInput): string {
  const date = toDate(d);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: APP_TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(d: DateInput): string {
  const date = toDate(d);
  if (!date) return "—";
  const s = new Intl.DateTimeFormat("en-IN", {
    timeZone: APP_TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
  return `${s} IST`;
}

/** "2 hours ago"-style text for notification lists. */
export function timeAgo(d: DateInput, now: Date = new Date()): string {
  const date = toDate(d);
  if (!date) return "—";
  const sec = Math.round((now.getTime() - date.getTime()) / 1000);
  if (sec < 45) return "just now";
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} min ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  const day = Math.round(hr / 24);
  if (day < 7) return `${day} day${day === 1 ? "" : "s"} ago`;
  return formatDate(date);
}

/** YYYY-MM-DD for the given instant, as seen in IST. */
export function toIstDateString(d: Date): string {
  const shifted = new Date(d.getTime() + IST_OFFSET_MIN * 60_000);
  return shifted.toISOString().slice(0, 10);
}

export function todayIst(now: Date = new Date()): string {
  return toIstDateString(now);
}

/** Parses "YYYY-MM-DD" as midnight IST and returns the matching instant. */
export function parseIstDate(value: string): Date | null {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const [y, mo, da] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const utc = Date.UTC(y, mo - 1, da) - IST_OFFSET_MIN * 60_000;
  const date = new Date(utc);
  // Reject impossible dates such as 2026-02-31.
  if (toIstDateString(date) !== value) return null;
  return date;
}

/** Adds whole days to an instant. */
export function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * 86_400_000);
}

/** Start of the month (IST) as YYYY-MM label, used for monthly report buckets. */
export function istMonthKey(d: Date): string {
  return toIstDateString(d).slice(0, 7);
}

export function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, 1)));
}
