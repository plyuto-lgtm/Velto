import { describe, expect, it } from "vitest";

import { dayTotals, rowTotals, scheduleCounts, uncoveredTotal } from "./aggregates";

const mk = (
  id: string,
  date: string,
  from: string,
  to: string,
  siteId: string,
  workerId: string | null,
  publishedAt: string | null = "2026-03-01T00:00:00Z",
  updatedAt = "2026-03-01T00:00:00Z",
) => ({
  id,
  date,
  siteId,
  workerId,
  startsAt: `${date}T${from}:00Z`,
  endsAt: `${date}T${to}:00Z`,
  publishedAt,
  updatedAt,
});

const shifts = [
  mk("a", "2026-03-02", "07:00", "09:30", "s1", "w1"),
  mk("b", "2026-03-02", "18:00", "20:00", "s2", null, null),
  mk("c", "2026-03-04", "08:00", "12:00", "s1", "w1", "2026-03-01T00:00:00Z", "2026-03-02T00:00:00Z"),
];

describe("dayTotals", () => {
  it("sums hours and counts per day, with zeros for empty days", () => {
    expect(dayTotals(shifts, ["2026-03-02", "2026-03-03", "2026-03-04"])).toEqual([
      { date: "2026-03-02", hours: 4.5, count: 2 },
      { date: "2026-03-03", hours: 0, count: 0 },
      { date: "2026-03-04", hours: 4, count: 1 },
    ]);
  });
});

describe("rowTotals", () => {
  it("totals by site", () => {
    expect(rowTotals(shifts, "site")).toEqual({ s1: 6.5, s2: 2 });
  });
  it("totals by worker and skips uncovered", () => {
    expect(rowTotals(shifts, "worker")).toEqual({ w1: 6.5 });
  });
});

describe("uncoveredTotal", () => {
  it("sums shifts without a worker", () => {
    expect(uncoveredTotal(shifts)).toEqual({ hours: 2, count: 1 });
    expect(uncoveredTotal([])).toEqual({ hours: 0, count: 0 });
  });
});

describe("scheduleCounts", () => {
  it("splits published/unpublished and separates uncovered from other warnings", () => {
    expect(
      scheduleCounts(shifts, [
        { kind: "uncovered", shiftId: "b" },
        { kind: "worker_over_hours", workerId: "w1", planned: 6.5, contract: 5 },
        { kind: "double_booking", workerId: "w1", shiftIds: ["a", "c"] },
      ]),
    ).toEqual({ published: 1, unpublished: 2, uncovered: 1, warnings: 2 });
  });
});
