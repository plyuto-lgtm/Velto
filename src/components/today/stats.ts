import type { TodayStatus } from "@/server/repo/today";

export type TodayStatKey = "working" | "late" | "uncovered" | "done";
export type TodayStat = { key: TodayStatKey; value: number; tone: "success" | "destructive" | "warning" | "outline" };

/** Four headline numbers for the Today page, derived from todayBoard counts. Zero counts get a neutral tone. */
export function todayStats(counts: Record<TodayStatus, number>): TodayStat[] {
  return [
    { key: "working", value: counts.in, tone: counts.in > 0 ? "success" : "outline" },
    { key: "late", value: counts.late, tone: counts.late > 0 ? "destructive" : "outline" },
    { key: "uncovered", value: counts.uncovered, tone: counts.uncovered > 0 ? "warning" : "outline" },
    { key: "done", value: counts.done, tone: "outline" },
  ];
}
