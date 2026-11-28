import { describe, expect, it } from "vitest";

import { formatPhone, WEEKDAY_LETTERS, WEEKDAY_NAMES, WEEKDAYS, weekdayNames } from "./weekdays";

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
  it("has seven letters and names", () => {
    expect(WEEKDAYS).toHaveLength(7);
    expect(Object.values(WEEKDAY_LETTERS).join("")).toBe("STQQSSD");
    expect(Object.keys(WEEKDAY_NAMES)).toHaveLength(7);
  });
  it("returns names in week order", () => {
    expect(weekdayNames([5, 1])).toEqual(["Segunda-feira", "Sexta-feira"]);
    expect(weekdayNames([])).toEqual([]);
  });
});
