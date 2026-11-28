// @vitest-environment node
import { describe, expect, it } from "vitest";

import type { TimeRecord } from "@/server/repo/time-records";

import { deviatesFromPlan, filterByStatus, groupByWorker, monthStatus, parseStatus, statusCounts } from "./records";

const rec = (workerId: string, roundedHours: number, flags: TimeRecord["flags"] = []): TimeRecord => ({
  workerId,
  siteId: "s",
  shiftId: "x",
  date: "2026-11-02",
  inId: `${workerId}${roundedHours}${flags.join("")}`,
  outId: null,
  in: "",
  out: null,
  hours: roundedHours,
  roundedHours,
  plannedHours: null,
  flags,
});

describe("time records helpers", () => {
  const records = [rec("a", 4), rec("b", 2, ["missing_out"]), rec("a", 3.5, ["edited"]), rec("b", 1, ["no_shift"])];

  it("parses status", () => {
    expect(parseStatus("review")).toBe("review");
    expect(parseStatus("ok")).toBe("ok");
    expect(parseStatus("x")).toBe("all");
    expect(parseStatus(undefined)).toBe("all");
  });
  it("counts and filters (edited alone is OK)", () => {
    expect(statusCounts(records)).toEqual({ all: 4, review: 2, ok: 2 });
    expect(filterByStatus(records, "review")).toHaveLength(2);
    expect(filterByStatus(records, "ok").every((r) => !r.flags.includes("no_shift"))).toBe(true);
    expect(filterByStatus(records, "all")).toHaveLength(4);
  });
  it("groups by worker with totals", () => {
    const g = groupByWorker(records);
    expect(g.map((x) => [x.workerId, x.count, x.hours])).toEqual([
      ["a", 2, 7.5],
      ["b", 2, 3],
    ]);
  });
  it("detects deviation beyond the threshold", () => {
    const plan = "2026-11-02T08:00:00.000Z";
    expect(deviatesFromPlan("2026-11-02T08:10:00.000Z", plan, 10)).toBe(false);
    expect(deviatesFromPlan("2026-11-02T08:11:00.000Z", plan, 10)).toBe(true);
    expect(deviatesFromPlan("2026-11-02T07:45:00.000Z", plan, 10)).toBe(true);
  });
  it("summarises the month", () => {
    expect(monthStatus([])).toEqual({ ready: true, toReview: 0, worked: 0, planned: 0 });
    expect(
      monthStatus([
        { workedHours: 10, plannedHours: 12, toReview: 1 },
        { workedHours: 5, plannedHours: 4, toReview: 2 },
      ]),
    ).toEqual({ ready: false, toReview: 3, worked: 15, planned: 16 });
  });
});
