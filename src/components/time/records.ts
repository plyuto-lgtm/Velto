import type { TimeRecord } from "@/server/repo/time-records";
import { needsReview } from "@/server/repo/time-records";

export type RecordStatus = "all" | "review" | "ok";

export function parseStatus(v: string | undefined): RecordStatus {
  return v === "review" || v === "ok" ? v : "all";
}

export function statusCounts(records: TimeRecord[]): Record<RecordStatus, number> {
  const review = records.filter(needsReview).length;
  return { all: records.length, review, ok: records.length - review };
}

export function filterByStatus<T extends TimeRecord>(records: T[], status: RecordStatus): T[] {
  if (status === "all") return records;
  return records.filter((r) => needsReview(r) === (status === "review"));
}

export type RecordGroup<T> = { workerId: string; rows: T[]; count: number; hours: number };

/** Groups rows by worker (order of first appearance); hours = sum of rounded hours. */
export function groupByWorker<T extends Pick<TimeRecord, "workerId" | "roundedHours">>(rows: T[]): RecordGroup<T>[] {
  const map = new Map<string, RecordGroup<T>>();
  for (const r of rows) {
    const g = map.get(r.workerId) ?? { workerId: r.workerId, rows: [], count: 0, hours: 0 };
    g.rows.push(r);
    g.count++;
    g.hours += r.roundedHours;
    map.set(r.workerId, g);
  }
  return [...map.values()];
}

/** True when the actual time differs from the planned time by more than the threshold (minutes). */
export function deviatesFromPlan(actualIso: string, plannedIso: string, thresholdMin: number): boolean {
  return Math.abs(Date.parse(actualIso) - Date.parse(plannedIso)) > thresholdMin * 60_000;
}

export type MonthStatus = { ready: boolean; toReview: number; worked: number; planned: number };

export function monthStatus(rows: Array<{ workedHours: number; plannedHours: number; toReview: number }>): MonthStatus {
  const toReview = rows.reduce((n, r) => n + r.toReview, 0);
  return {
    ready: toReview === 0,
    toReview,
    worked: rows.reduce((n, r) => n + r.workedHours, 0),
    planned: rows.reduce((n, r) => n + r.plannedHours, 0),
  };
}
