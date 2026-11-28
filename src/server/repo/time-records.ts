import { addDays, hoursBetween, utcToZoned, zonedToUtc } from "@/lib/time";

import { newId, store } from "../mock-store";
import type { ClockEvent, Id } from "../types";
import { getSettings } from "./settings";

const iso = (ms: number) => new Date(ms).toISOString();

/** Rounds to the nearest quarter hour (interview default: actual hours, 15-minute rounding). */
export const roundQuarter = (h: number) => Math.round(h * 4) / 4;

/**
 * Events as they count now: each original replaced by its latest correction, sorted by effective time.
 * Originals and corrections both stay stored (append-only, CLAUDE.md rule 2).
 */
export function effectiveEvents(companyId: Id, workerId?: Id): ClockEvent[] {
  const all = store().clockEvents.filter(
    (e) => e.companyId === companyId && (workerId === undefined || e.workerId === workerId),
  );
  const latest = new Map<Id, ClockEvent>();
  for (const e of [...all].sort((a, b) => a.serverTime.localeCompare(b.serverTime))) {
    if (e.corrects) latest.set(e.corrects, e);
  }
  return all
    .filter((e) => e.corrects === null)
    .map((e) => latest.get(e.id) ?? e)
    .sort((a, b) => a.effectiveTime.localeCompare(b.effectiveTime));
}

export type RecordFlag = "missing_out" | "no_shift" | "edited" | "long";

export type TimeRecord = {
  workerId: Id;
  siteId: Id;
  shiftId: Id | null;
  /** Local date of the check-in. */
  date: string;
  /** Original (uncorrected) ids, which is what a correction must point at. */
  inId: Id;
  outId: Id | null;
  in: string;
  out: string | null;
  hours: number;
  roundedHours: number;
  plannedHours: number | null;
  flags: RecordFlag[];
};

const LONG_HOURS = 12;

/** Pairs each "in" with the next "out" of the same worker. */
export async function timeRecords(
  companyId: Id,
  { from, to, workerId }: { from: string; to: string; workerId?: Id },
): Promise<TimeRecord[]> {
  const { timezone } = await getSettings(companyId);
  const shifts = store().shifts;
  const events = effectiveEvents(companyId, workerId);
  const byWorker = new Map<Id, ClockEvent[]>();
  for (const e of events) byWorker.set(e.workerId, [...(byWorker.get(e.workerId) ?? []), e]);
  const out: TimeRecord[] = [];
  for (const list of byWorker.values()) {
    for (let i = 0; i < list.length; i++) {
      const e = list[i]!;
      if (e.type !== "in") continue;
      const date = utcToZoned(e.effectiveTime, timezone).date;
      if (date < from || date > to) continue;
      const next = list[i + 1];
      const o = next?.type === "out" ? next : null;
      const hours = o ? hoursBetween(e.effectiveTime, o.effectiveTime) : 0;
      const shift = e.shiftId ? shifts.find((x) => x.id === e.shiftId) : undefined;
      const flags: RecordFlag[] = [];
      if (!o) flags.push("missing_out");
      if (!e.shiftId) flags.push("no_shift");
      if (e.corrects || o?.corrects || e.method === "owner" || o?.method === "owner") flags.push("edited");
      if (hours > LONG_HOURS) flags.push("long");
      out.push({
        workerId: e.workerId,
        siteId: e.siteId,
        shiftId: e.shiftId,
        date,
        inId: e.corrects ?? e.id,
        outId: o ? (o.corrects ?? o.id) : null,
        in: e.effectiveTime,
        out: o?.effectiveTime ?? null,
        hours,
        roundedHours: roundQuarter(hours),
        plannedHours: shift ? hoursBetween(shift.startsAt, shift.endsAt) : null,
        flags,
      });
    }
  }
  return out.sort((a, b) => a.in.localeCompare(b.in));
}

/** Records needing a look before month end. */
export const needsReview = (r: TimeRecord) =>
  r.flags.some((f) => f === "missing_out" || f === "no_shift" || f === "long");

// ---------- Corrections (new events only) ----------

/** Corrects the time of one event. Adds a new event; the original stays. */
export async function correctEvent(
  companyId: Id,
  eventId: Id,
  input: { date: string; time: string; reason: string },
  actor: string,
  now = Date.now(),
): Promise<ClockEvent> {
  const s = store();
  const original = s.clockEvents.find((e) => e.id === eventId && e.companyId === companyId && e.corrects === null);
  if (!original) throw new Error("event_not_found");
  const { timezone } = await getSettings(companyId);
  const event: ClockEvent = {
    ...original,
    id: newId("clock"),
    method: "owner",
    deviceTime: null,
    serverTime: iso(now),
    effectiveTime: zonedToUtc(input.date, input.time, timezone),
    offline: false,
    corrects: original.id,
    reason: input.reason,
    actor,
  };
  s.clockEvents.push(event);
  return event;
}

/** Adds an event the worker forgot (usually a missing check-out). */
export async function addEvent(
  companyId: Id,
  input: {
    workerId: Id;
    siteId: Id;
    shiftId: Id | null;
    type: "in" | "out";
    date: string;
    time: string;
    reason: string;
  },
  actor: string,
  now = Date.now(),
): Promise<ClockEvent> {
  const s = store();
  if (!s.workers.some((w) => w.id === input.workerId && w.companyId === companyId)) throw new Error("worker_not_found");
  if (!s.sites.some((x) => x.id === input.siteId && x.companyId === companyId)) throw new Error("site_not_found");
  const { timezone } = await getSettings(companyId);
  const event: ClockEvent = {
    id: newId("clock"),
    companyId,
    workerId: input.workerId,
    shiftId: input.shiftId,
    siteId: input.siteId,
    type: input.type,
    method: "owner",
    deviceTime: null,
    serverTime: iso(now),
    effectiveTime: zonedToUtc(input.date, input.time, timezone),
    offline: false,
    corrects: null,
    reason: input.reason,
    actor,
  };
  s.clockEvents.push(event);
  return event;
}

/** Every event for one original, oldest first: the audit trail shown next to a record. */
export async function eventHistory(companyId: Id, eventId: Id): Promise<ClockEvent[]> {
  return store()
    .clockEvents.filter((e) => e.companyId === companyId && (e.id === eventId || e.corrects === eventId))
    .sort((a, b) => a.serverTime.localeCompare(b.serverTime));
}

// ---------- Month end ----------

export type MonthRow = {
  workerId: Id;
  name: string;
  plannedHours: number;
  workedHours: number;
  absences: number;
  toReview: number;
};

export function monthRange(month: string): { from: string; to: string } {
  const from = `${month}-01`;
  const [y, m] = month.split("-").map(Number) as [number, number];
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
  return { from, to: addDays(next, -1) };
}

/** One row per worker (active, or with records in the month). Planned = published, not cancelled, assigned shifts. */
export async function monthSummary(companyId: Id, month: string): Promise<MonthRow[]> {
  const s = store();
  const { from, to } = monthRange(month);
  const records = await timeRecords(companyId, { from, to });
  const rows: MonthRow[] = [];
  for (const w of s.workers.filter((x) => x.companyId === companyId)) {
    const mine = records.filter((r) => r.workerId === w.id);
    if (w.archivedAt && mine.length === 0) continue;
    const planned = s.shifts.filter(
      (x) =>
        x.companyId === companyId &&
        x.workerId === w.id &&
        x.cancelledAt === null &&
        x.publishedAt !== null &&
        x.date >= from &&
        x.date <= to,
    );
    const absences = s.absences.filter((a) => {
      if (a.companyId !== companyId || a.workerId !== w.id) return false;
      const date = s.shifts.find((x) => x.id === a.shiftId)?.date;
      return date !== undefined && date >= from && date <= to;
    });
    rows.push({
      workerId: w.id,
      name: w.name,
      plannedHours: planned.reduce((n, x) => n + hoursBetween(x.startsAt, x.endsAt), 0),
      workedHours: mine.reduce((n, r) => n + r.roundedHours, 0),
      absences: absences.length,
      toReview: mine.filter(needsReview).length,
    });
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name, "pt"));
}
