import { describe, expect, it } from "vitest";

import { dayAnchor, groupByDate, hasShiftMap, rollingDays } from "./week-strip";

describe("week strip helpers", () => {
  it("builds consecutive days across a month end", () => {
    expect(rollingDays("2026-11-28", 4)).toEqual(["2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01"]);
  });
  it("maps which days have a shift", () => {
    const days = rollingDays("2026-11-28", 3);
    expect(hasShiftMap(days, [{ date: "2026-11-29" }, { date: "2026-11-29" }, { date: "2027-01-01" }])).toEqual({
      "2026-11-28": false,
      "2026-11-29": true,
      "2026-11-30": false,
    });
  });
  it("groups by date keeping order", () => {
    const g = groupByDate([
      { date: "a", n: 1 },
      { date: "b", n: 2 },
      { date: "a", n: 3 },
    ]);
    expect(g.get("a")?.map((x) => x.n)).toEqual([1, 3]);
  });
  it("anchors", () => expect(dayAnchor("2026-11-28")).toBe("day-2026-11-28"));
});
