import { getServerEnv } from "@/lib/env";

/**
 * Safely parses a Date or ISO date string.
 * Returns null for null, undefined, empty strings, or invalid dates.
 */
export function parseDateSafe(
  input: string | Date | null | undefined,
): Date | null {
  if (input === null || input === undefined) {
    return null;
  }

  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : new Date(input.getTime());
  }

  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return null;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Formats a valid date input as a UTC ISO 8601 string, or returns null.
 */
export function toIsoStringSafe(
  input: string | Date | null | undefined,
): string | null {
  const parsed = parseDateSafe(input);
  return parsed ? parsed.toISOString() : null;
}

/**
 * Formats a date in the given IANA timezone (defaults to APP_TIMEZONE).
 * Returns null if the input date is null or invalid.
 */
export function formatInTimezone(
  input: string | Date | null | undefined,
  timeZone = getServerEnv().APP_TIMEZONE,
  locale = "en-IN",
): string | null {
  const parsed = parseDateSafe(input);
  if (!parsed) {
    return null;
  }

  return new Intl.DateTimeFormat(locale, {
    timeZone,
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(parsed);
}

/**
 * Returns a YYYY-MM-DD calendar date key for the given date in a timezone.
 * Returns null if the input date is null or invalid.
 */
export function getDateKeyInTimezone(
  input: string | Date | null | undefined,
  timeZone = getServerEnv().APP_TIMEZONE,
): string | null {
  const parsed = parseDateSafe(input);
  if (!parsed) {
    return null;
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(parsed);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;

  if (!year || !month || !day) {
    return null;
  }

  return `${year}-${month}-${day}`;
}

/**
 * Compares two dates chronologically.
 * Returns -1 if a < b, 0 if a === b, 1 if a > b, or null if either is invalid.
 */
export function compareDates(
  a: string | Date | null | undefined,
  b: string | Date | null | undefined,
): -1 | 0 | 1 | null {
  const dateA = parseDateSafe(a);
  const dateB = parseDateSafe(b);
  if (!dateA || !dateB) {
    return null;
  }

  const diff = dateA.getTime() - dateB.getTime();
  if (diff < 0) return -1;
  if (diff > 0) return 1;
  return 0;
}

/**
 * Returns true if `a` is strictly before `b`. Returns false if either is invalid.
 */
export function isBeforeDate(
  a: string | Date | null | undefined,
  b: string | Date | null | undefined,
): boolean {
  return compareDates(a, b) === -1;
}

/**
 * Returns true if `dueDate` is strictly before `referenceDate` (defaults to now).
 * Returns false when `dueDate` is null or invalid.
 */
export function isPastDue(
  dueDate: string | Date | null | undefined,
  referenceDate: Date = new Date(),
): boolean {
  return isBeforeDate(dueDate, referenceDate);
}
