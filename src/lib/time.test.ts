import { describe, expect, it } from "vitest";

import {
  addDays,
  hoursBetween,
  isLocalDate,
  isLocalTime,
  shiftInstants,
  todayIn,
  utcToZoned,
  weekDates,
  weekStart,
  weekdayOf,
  zonedToUtc,
} from "./time";

describe("time zones (Europe/Lisbon)", () => {
  it("converts winter time (UTC+0)", () => {
    expect(zonedToUtc("2026-12-01", "08:00")).toBe("2026-12-01T08:00:00.000Z");
  });
  it("converts summer time (UTC+1)", () => {
    expect(zonedToUtc("2026-07-01", "08:00")).toBe("2026-07-01T07:00:00.000Z");
  });
  it("round-trips", () => {
    expect(utcToZoned("2026-07-01T07:00:00.000Z")).toEqual({ date: "2026-07-01", time: "08:00" });
  });
  it("handles the DST switch day", () => {
    // 29 Mar 2026: clocks go 01:00 -> 02:00
    expect(zonedToUtc("2026-03-29", "09:00")).toBe("2026-03-29T08:00:00.000Z");
  });
  it("todayIn uses the zone", () => {
    expect(todayIn("Europe/Lisbon", Date.parse("2026-07-01T23:30:00Z"))).toBe("2026-07-02");
  });
});

describe("calendar", () => {
  it("adds days across months and years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("finds weekday and week start", () => {
    expect(weekdayOf("2026-11-30")).toBe(1);
    expect(weekdayOf("2026-11-29")).toBe(7);
    expect(weekStart("2026-11-29")).toBe("2026-11-23");
    expect(weekDates("2026-11-30")).toHaveLength(7);
    expect(weekDates("2026-11-30")[6]).toBe("2026-12-06");
  });
  it("validates formats", () => {
    expect(isLocalDate("2026-02-30")).toBe(false);
    expect(isLocalDate("2026-02-28")).toBe(true);
    expect(isLocalTime("24:00")).toBe(false);
    expect(isLocalTime("07:30")).toBe(true);
  });
});

describe("shiftInstants", () => {
  it("same-day shift", () => {
    const s = shiftInstants("2026-12-01", "08:00", "12:30");
    expect(hoursBetween(s.startsAt, s.endsAt)).toBe(4.5);
  });
  it("crosses midnight", () => {
    const s = shiftInstants("2026-12-01", "22:00", "02:00");
    expect(s.endsAt).toBe("2026-12-02T02:00:00.000Z");
    expect(hoursBetween(s.startsAt, s.endsAt)).toBe(4);
  });
});
