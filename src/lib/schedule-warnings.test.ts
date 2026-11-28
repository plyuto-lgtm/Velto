import { describe, expect, it } from "vitest";

import { shiftInstants } from "@/lib/time";

import { scheduleWarnings } from "@/lib/schedule-warnings";
import { seedStore } from "@/server/mock-store";
import type { Shift } from "@/server/types";

const { workers, sites } = seedStore();

let n = 0;
function mk(over: { siteId?: string; workerId?: string | null; date: string; start: string; end: string }): Shift {
  const { siteId = "site-1", workerId = "worker-1", date, start, end } = over;
  return {
    id: `s${++n}`,
    companyId: "company-demo",
    siteId,
    workerId,
    date,
    start,
    end,
    ...shiftInstants(date, start, end),
    note: null,
    ruleId: null,
    cancelledAt: null,
    publishedAt: null,
    publishedWorkerId: null,
    updatedAt: "2026-03-01T00:00:00.000Z",
  };
}

describe("scheduleWarnings", () => {
  it("returns nothing for a healthy week", () => {
    const shifts = [mk({ date: "2026-03-02", start: "07:00", end: "10:00" })];
    expect(scheduleWarnings(shifts, workers, sites)).toEqual([]);
  });

  it("flags uncovered shifts", () => {
    const s = mk({ workerId: null, date: "2026-03-02", start: "07:00", end: "10:00" });
    expect(scheduleWarnings([s], workers, sites)).toEqual([{ kind: "uncovered", shiftId: s.id }]);
  });

  it("flags overlapping shifts of one worker as double booking", () => {
    const a = mk({ date: "2026-03-02", start: "07:00", end: "10:00" });
    const b = mk({ siteId: "site-2", date: "2026-03-02", start: "09:00", end: "11:00" });
    const w = scheduleWarnings([a, b], workers, sites);
    expect(w).toContainEqual({ kind: "double_booking", workerId: "worker-1", shiftIds: [a.id, b.id] });
  });

  it("does not flag back-to-back shifts", () => {
    const a = mk({ date: "2026-03-02", start: "07:00", end: "10:00" });
    const b = mk({ date: "2026-03-02", start: "10:00", end: "12:00" });
    expect(scheduleWarnings([a, b], workers, sites).filter((x) => x.kind === "double_booking")).toEqual([]);
  });

  it("does not flag the same hours for different workers", () => {
    const a = mk({ date: "2026-03-02", start: "07:00", end: "10:00" });
    const b = mk({ workerId: "worker-2", date: "2026-03-02", start: "07:00", end: "10:00" });
    expect(scheduleWarnings([a, b], workers, sites).filter((x) => x.kind === "double_booking")).toEqual([]);
  });

  it("flags a worker over contract hours", () => {
    // worker-1 contract is 20h/week; 5 x 5h = 25h
    const shifts = ["02", "03", "04", "05", "06"].map((d) =>
      mk({ date: `2026-03-${d}`, start: "08:00", end: "13:00" }),
    );
    const w = scheduleWarnings(shifts, workers, sites);
    expect(w).toContainEqual({ kind: "worker_over_hours", workerId: "worker-1", planned: 25, contract: 20 });
  });

  it("does not flag a worker exactly at contract hours", () => {
    const shifts = ["02", "03", "04", "05"].map((d) => mk({ date: `2026-03-${d}`, start: "08:00", end: "13:00" }));
    expect(scheduleWarnings(shifts, workers, sites).filter((x) => x.kind === "worker_over_hours")).toEqual([]);
  });

  it("flags a site over monthly contract hours using monthShifts", () => {
    // site-2 contract is 40h/month; 11 x 4h = 44h across the month, only one shift in the week
    const week = [mk({ siteId: "site-2", workerId: "worker-2", date: "2026-03-03", start: "18:00", end: "22:00" })];
    const month = Array.from({ length: 11 }, (_, i) =>
      mk({
        siteId: "site-2",
        workerId: "worker-2",
        date: `2026-03-${String(i + 3).padStart(2, "0")}`,
        start: "18:00",
        end: "22:00",
      }),
    );
    expect(scheduleWarnings(week, workers, sites, week).filter((x) => x.kind === "site_over_hours")).toEqual([]);
    const w = scheduleWarnings(week, workers, sites, month);
    expect(w).toContainEqual({ kind: "site_over_hours", siteId: "site-2", planned: 44, contract: 40 });
  });
});
