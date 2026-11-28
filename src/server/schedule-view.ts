import "server-only";

import { addDays, weekDates } from "@/lib/time";

import { listSites, type SiteRow } from "./repo/sites";
import { getWeek, isUnpublished, listShiftsBetween, type WeekData } from "./repo/schedule";
import { listWorkers } from "./repo/workers";
import { scheduleWarnings, type ScheduleWarning } from "@/lib/schedule-warnings";
import type { Id, Worker } from "./types";

export type ScheduleView = WeekData & {
  sites: SiteRow[];
  workers: Worker[];
  warnings: ScheduleWarning[];
  /** Shifts created, edited or cancelled since the last publish. */
  unpublishedCount: number;
  /** Planned hours per worker this week and per site this month, for row totals. */
  workerHours: Record<Id, number>;
  siteHoursMonth: Record<Id, number>;
};

function monthBounds(date: string) {
  const first = `${date.slice(0, 7)}-01`;
  const next = addDays(first, 32).slice(0, 7);
  return { from: first, to: addDays(`${next}-01`, -1) };
}

export async function getScheduleView(companyId: Id, monday: string): Promise<ScheduleView> {
  const [week, sites, workers] = await Promise.all([
    getWeek(companyId, monday),
    listSites(companyId),
    listWorkers(companyId),
  ]);
  const dates = weekDates(monday);
  const from = monthBounds(dates[0]!).from;
  const to = monthBounds(dates[6]!).to;
  const monthShifts = await listShiftsBetween(companyId, from, to);
  const warnings = scheduleWarnings(week.shifts, workers, sites, monthShifts);

  const hours = (s: { startsAt: string; endsAt: string }) => (Date.parse(s.endsAt) - Date.parse(s.startsAt)) / 3.6e6;
  const workerHours: Record<Id, number> = {};
  for (const s of week.shifts) if (s.workerId) workerHours[s.workerId] = (workerHours[s.workerId] ?? 0) + hours(s);
  // Site totals use the month of the week's Thursday (ISO rule for which month a week belongs to).
  const month = dates[3]!.slice(0, 7);
  const siteHoursMonth: Record<Id, number> = {};
  for (const s of monthShifts) {
    if (s.date.startsWith(month)) siteHoursMonth[s.siteId] = (siteHoursMonth[s.siteId] ?? 0) + hours(s);
  }

  return {
    ...week,
    sites,
    workers,
    warnings,
    unpublishedCount: week.shifts.filter(isUnpublished).length + week.cancelledUnpublished.length,
    workerHours,
    siteHoursMonth,
  };
}
