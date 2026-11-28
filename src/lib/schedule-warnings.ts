import { hoursBetween } from "@/lib/time";

import type { Id, Shift, Site, Worker } from "@/server/types";

export type ScheduleWarning =
  | { kind: "double_booking"; workerId: Id; shiftIds: [Id, Id] }
  | { kind: "worker_over_hours"; workerId: Id; planned: number; contract: number }
  | { kind: "site_over_hours"; siteId: Id; planned: number; contract: number }
  | { kind: "uncovered"; shiftId: Id };

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Warnings for one week. They never block saving or publishing.
 * @param weekShifts active shifts of the week
 * @param monthShifts active shifts of every month the week touches (for site contract hours per month)
 */
export function scheduleWarnings(
  weekShifts: Shift[],
  workers: Worker[],
  sites: Site[],
  monthShifts: Shift[] = weekShifts,
): ScheduleWarning[] {
  const out: ScheduleWarning[] = [];

  for (const s of weekShifts) if (s.workerId === null) out.push({ kind: "uncovered", shiftId: s.id });

  const byWorker = new Map<Id, Shift[]>();
  for (const s of weekShifts) {
    if (s.workerId === null) continue;
    byWorker.set(s.workerId, [...(byWorker.get(s.workerId) ?? []), s]);
  }
  for (const [workerId, list] of byWorker) {
    const sorted = [...list].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i]!;
        const b = sorted[j]!;
        if (b.startsAt >= a.endsAt) break;
        out.push({ kind: "double_booking", workerId, shiftIds: [a.id, b.id] });
      }
    }
    const worker = workers.find((w) => w.id === workerId);
    const planned = round(list.reduce((sum, s) => sum + hoursBetween(s.startsAt, s.endsAt), 0));
    if (worker && planned > worker.contractHoursWeek) {
      out.push({ kind: "worker_over_hours", workerId, planned, contract: worker.contractHoursWeek });
    }
  }

  const months = new Set(weekShifts.map((s) => s.date.slice(0, 7)));
  for (const site of sites) {
    for (const month of months) {
      const planned = round(
        monthShifts
          .filter((s) => s.siteId === site.id && s.date.startsWith(month))
          .reduce((sum, s) => sum + hoursBetween(s.startsAt, s.endsAt), 0),
      );
      if (planned > site.contractHoursMonth) {
        out.push({ kind: "site_over_hours", siteId: site.id, planned, contract: site.contractHoursMonth });
      }
    }
  }
  return out;
}

/** Shift ids involved in any warning, for highlighting cells. */
export function warnedShiftIds(warnings: ScheduleWarning[]): Set<Id> {
  const ids = new Set<Id>();
  for (const w of warnings) {
    if (w.kind === "double_booking") w.shiftIds.forEach((id) => ids.add(id));
    if (w.kind === "uncovered") ids.add(w.shiftId);
  }
  return ids;
}
