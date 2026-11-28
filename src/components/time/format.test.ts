import { describe, expect, it } from "vitest";

import { formatDiff, formatHours, isMonth, monthLabel, shiftMonth } from "./format";

describe("time format", () => {
  it("formats hours with at most one decimal", () => {
    expect(formatHours(12.5)).toBe("12,5 h");
    expect(formatHours(8)).toBe("8 h");
    expect(formatHours(7.25)).toMatch(/^7,[23] h$/);
  });
  it("formats signed differences", () => {
    expect(formatDiff(1.5)).toBe("+1,5 h");
    expect(formatDiff(-2)).toBe("−2 h");
    expect(formatDiff(0)).toBe("0 h");
    expect(formatDiff(-0.01)).toBe("0 h");
  });
  it("formats numbers and months for EN", () => {
    expect(formatHours(12.5, "en")).toBe("12.5 h");
    expect(formatDiff(-2, "en")).toBe("−2 h");
    expect(formatDiff(1.5, "en")).toBe("+1.5 h");
    expect(monthLabel("2026-11", "en")).toBe("November 2026");
  });
  it("labels months in PT", () => {
    expect(monthLabel("2026-11")).toBe("novembro de 2026");
    expect(monthLabel("2027-03")).toBe("março de 2027");
  });
  it("shifts months across year boundaries", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-11", 0)).toBe("2026-11");
  });
  it("validates month strings", () => {
    expect(isMonth("2026-11")).toBe(true);
    expect(isMonth("2026-13")).toBe(false);
    expect(isMonth(undefined)).toBe(false);
  });
});
