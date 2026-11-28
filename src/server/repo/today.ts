import { todayIn, weekStart } from "@/lib/time";

import { store } from "../mock-store";
import type { Absence, ClockEvent, Id, Shift } from "../types";
import { getWeek } from "./schedule";
import { getSettings } from "./settings";
import { effectiveEvents } from "./time-records";

export type TodayStatus = "late" | "uncovered" | "in" | "upcoming" | "done";

export type TodayItem = {
  shift: Shift;
  status: TodayStatus;
  checkIn: ClockEvent | null;
  checkOut: ClockEvent | null;
  absence: Absence | null;
  /** Minutes late (only for "late", or for "in" when the check-in came after the threshold). */
  lateMin: number | null;
};

const ORDER: Record<TodayStatus, number> = { late: 0, uncovered: 1, in: 2, upcoming: 3, done: 4 };

/** Today's shifts with what actually happened. Problems first. */
export async function todayBoard(companyId: Id, now = Date.now()) {
  const s = store();
  const settings = await getSettings(companyId);
  const date = todayIn(settings.timezone, now);
  const { shifts } = await getWeek(companyId, weekStart(date), settings.timezone);
  const events = effectiveEvents(companyId);
  const thresholdMs = settings.lateThresholdMin * 60_000;
  const items: TodayItem[] = shifts
    .filter((x) => x.date === date)
    .map((shift) => {
      const absence = s.absences.filter((a) => a.shiftId === shift.id).at(-1) ?? null;
      const mine = events.filter((e) => e.shiftId === shift.id && e.workerId === shift.workerId);
      const checkIn = mine.find((e) => e.type === "in") ?? null;
      const checkOut = checkIn
        ? (mine.find((e) => e.type === "out" && e.effectiveTime >= checkIn.effectiveTime) ?? null)
        : null;
      const start = Date.parse(shift.startsAt);
      let status: TodayStatus;
      let lateMin: number | null = null;
      if (shift.workerId === null) status = "uncovered";
      else if (checkOut) status = "done";
      else if (checkIn) {
        status = "in";
        const late = Date.parse(checkIn.effectiveTime) - start;
        if (late > thresholdMs) lateMin = Math.round(late / 60_000);
      } else if (now > start + thresholdMs) {
        status = "late";
        lateMin = Math.round((now - start) / 60_000);
      } else status = "upcoming";
      return { shift, status, checkIn, checkOut, absence, lateMin };
    })
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.shift.startsAt.localeCompare(b.shift.startsAt));
  const counts = { late: 0, uncovered: 0, in: 0, upcoming: 0, done: 0 } satisfies Record<TodayStatus, number>;
  for (const i of items) counts[i.status]++;
  return {
    date,
    items,
    counts,
    openIssues: s.issues.filter((i) => i.companyId === companyId && i.status === "open").length,
  };
}
