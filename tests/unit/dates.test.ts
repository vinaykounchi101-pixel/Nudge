import { describe, expect, it } from "vitest";
import {
  compareDates,
  formatInTimezone,
  getDateKeyInTimezone,
  isBeforeDate,
  isPastDue,
  parseDateSafe,
  toIsoStringSafe,
} from "@/lib/dates";

describe("date utilities", () => {
  it("safely parses valid dates and returns null for invalid or empty inputs", () => {
    expect(parseDateSafe(null)).toBeNull();
    expect(parseDateSafe(undefined)).toBeNull();
    expect(parseDateSafe("")).toBeNull();
    expect(parseDateSafe("   ")).toBeNull();
    expect(parseDateSafe("not-a-date")).toBeNull();
    expect(parseDateSafe(new Date("invalid"))).toBeNull();

    const parsed = parseDateSafe("2026-12-15T12:00:00.000Z");
    expect(parsed).toBeInstanceOf(Date);
    expect(parsed?.toISOString()).toBe("2026-12-15T12:00:00.000Z");
  });

  it("formats dates to UTC ISO strings and timezone-aware strings", () => {
    const iso = "2026-12-15T18:30:00.000Z";
    expect(toIsoStringSafe(iso)).toBe(iso);
    expect(toIsoStringSafe("invalid")).toBeNull();

    // 18:30 UTC is 00:00 next day in Asia/Kolkata (UTC+05:30)
    expect(getDateKeyInTimezone(iso, "Asia/Kolkata")).toBe("2026-12-16");
    expect(getDateKeyInTimezone(iso, "UTC")).toBe("2026-12-15");
    expect(formatInTimezone(iso, "Asia/Kolkata", "en-IN")).toBeTruthy();
    expect(formatInTimezone(null, "Asia/Kolkata")).toBeNull();
  });

  it("compares dates and evaluates past-due status safely", () => {
    const earlier = "2026-12-15T10:00:00.000Z";
    const later = "2026-12-15T12:00:00.000Z";

    expect(compareDates(earlier, later)).toBe(-1);
    expect(compareDates(later, earlier)).toBe(1);
    expect(compareDates(earlier, earlier)).toBe(0);
    expect(compareDates(earlier, null)).toBeNull();

    expect(isBeforeDate(earlier, later)).toBe(true);
    expect(isBeforeDate(later, earlier)).toBe(false);
    expect(isPastDue(earlier, new Date(later))).toBe(true);
    expect(isPastDue(later, new Date(earlier))).toBe(false);
    expect(isPastDue(null, new Date(later))).toBe(false);
  });
});
