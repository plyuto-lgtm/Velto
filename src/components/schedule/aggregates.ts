import { hoursBetween } from "@/lib/time";
import type { ScheduleWarning } from "@/lib/schedule-warnings";
import type { Id, Shift } from "@/server/types";

type Timed = Pick<Shift, "startsAt" | "endsAt">;

/** True when the shift changed since it was last published. Mirrors server `isUnpublished`. */
export function isShiftUnpublished(s: Pick<Shift, "publishedAt" | "updatedAt">): boolean {
  return s.publishedAt === null || s.updatedAt > s.publishedAt;
}

const round = (n: number) => Math.round(n * 100) / 100;
const sum = (shifts: Timed[]) => round(shifts.reduce((t, s) => t + hoursBetween(s.startsAt, s.endsAt), 0));

export type DayTotal = { date: string; hours: number; count: number };

/** Planned hours and shift count for each given date (zero when empty). */
export function dayTotals(shifts: Array<Timed & Pick<Shift, "date">>, dates: string[]): DayTotal[] {
  return dates.map((date) => {
    const day = shifts.filter((s) => s.date === date);
    return { date, hours: sum(day), count: day.length };
  });
}

/** Planned hours per site (mode "site") or per worker (mode "worker"). Uncovered shifts are skipped in worker mode. */
export function rowTotals(
  shifts: Array<Timed & Pick<Shift, "siteId" | "workerId">>,
  mode: "site" | "worker",
): Record<Id, number> {
  const out: Record<Id, number> = {};
  for (const s of shifts) {
    const key = mode === "site" ? s.siteId : s.workerId;
    if (key === null) continue;
    out[key] = round((out[key] ?? 0) + hoursBetween(s.startsAt, s.endsAt));
  }
  return out;
}

/** Hours and count of shifts with no worker. */
export function uncoveredTotal(shifts: Array<Timed & Pick<Shift, "workerId">>): { hours: number; count: number } {
  const open = shifts.filter((s) => s.workerId === null);
  return { hours: sum(open), count: open.length };
}

export type ScheduleCounts = { published: number; unpublished: number; uncovered: number; warnings: number };

/**
 * Counts for the toolbar pills and legend. `warnings` excludes "uncovered" warnings,
 * which are counted separately as `uncovered`.
 */
export function scheduleCounts(
  shifts: Array<Pick<Shift, "workerId" | "publishedAt" | "updatedAt">>,
  warnings: ScheduleWarning[],
): ScheduleCounts {
  const unpublished = shifts.filter(isShiftUnpublished).length;
  return {
    published: shifts.length - unpublished,
    unpublished,
    uncovered: shifts.filter((s) => s.workerId === null).length,
    warnings: warnings.filter((w) => w.kind !== "uncovered").length,
  };
}
