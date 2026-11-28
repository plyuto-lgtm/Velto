import { describe, expect, it } from "vitest";

import { formatPhone, weekdayKey, WEEKDAYS, weekdayNames } from "./weekdays";

describe("formatPhone", () => {
  it("groups +351 numbers", () => {
    expect(formatPhone("+351900000001")).toBe("+351 900 000 001");
  });
  it("passes through other numbers", () => {
    expect(formatPhone("+4420791234")).toBe("+4420791234");
    expect(formatPhone("+35190000")).toBe("+35190000");
  });
});

describe("weekdays", () => {
  it("has seven days with keys", () => {
    expect(WEEKDAYS).toHaveLength(7);
    expect(WEEKDAYS.map(weekdayKey)).toEqual(["d1", "d2", "d3", "d4", "d5", "d6", "d7"]);
  });
  it("returns names in week order", () => {
    expect(weekdayNames([5, 1], (d) => `n${d}`)).toEqual(["n1", "n5"]);
    expect(weekdayNames([], (d) => `n${d}`)).toEqual([]);
  });
});
