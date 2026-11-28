import { describe, expect, it } from "vitest";

import { isQuietTime, quietRelease } from "./quiet-hours";

const TZ = "Europe/Lisbon";

describe("isQuietTime", () => {
  it("handles a window across midnight", () => {
    expect(isQuietTime("21:00", "21:00", "08:00")).toBe(true);
    expect(isQuietTime("23:59", "21:00", "08:00")).toBe(true);
    expect(isQuietTime("07:59", "21:00", "08:00")).toBe(true);
    expect(isQuietTime("08:00", "21:00", "08:00")).toBe(false);
    expect(isQuietTime("18:00", "21:00", "08:00")).toBe(false);
  });
  it("handles a same-day window and an empty one", () => {
    expect(isQuietTime("13:00", "12:00", "14:00")).toBe(true);
    expect(isQuietTime("14:00", "12:00", "14:00")).toBe(false);
    expect(isQuietTime("03:00", "00:00", "00:00")).toBe(false);
  });
});

describe("quietRelease", () => {
  it("returns now outside the window", () => {
    const now = Date.parse("2026-11-28T15:00:00Z");
    expect(quietRelease(now, "21:00", "08:00", TZ)).toBe(now);
  });
  it("holds an evening message until 08:00 the next day", () => {
    const now = Date.parse("2026-11-28T22:30:00Z");
    expect(new Date(quietRelease(now, "21:00", "08:00", TZ)).toISOString()).toBe("2026-11-29T08:00:00.000Z");
  });
  it("holds an early-morning message until 08:00 the same day", () => {
    const now = Date.parse("2026-11-29T05:00:00Z");
    expect(new Date(quietRelease(now, "21:00", "08:00", TZ)).toISOString()).toBe("2026-11-29T08:00:00.000Z");
  });
  it("uses local time in summer (UTC+1)", () => {
    const now = Date.parse("2026-07-01T20:30:00Z"); // 21:30 in Lisbon
    expect(new Date(quietRelease(now, "21:00", "08:00", TZ)).toISOString()).toBe("2026-07-02T07:00:00.000Z");
  });
});
