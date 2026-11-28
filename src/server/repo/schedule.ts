import type { MoveInput, RepeatInput, ShiftInput } from "@/lib/validation/shift";
import { DEFAULT_TZ, addDays, shiftInstants, weekDates, weekStart, weekdayOf } from "@/lib/time";

import { newId, store } from "../mock-store";
import type { Id, RecurrenceRule, ScheduleWeek, Shift, Weekday } from "../types";

// Mock clock that never returns the same instant twice, so "edited after publish"
// comparisons are reliable even within one millisecond.
let last = 0;
function now(): string {
  last = Math.max(Date.now(), last + 1);
  return new Date(last).toISOString();
}

function inWeek(date: string, monday: string): boolean {
  return weekDates(monday).includes(date);
}

function ruleApplies(rule: RecurrenceRule, date: string): boolean {
  return (
    rule.weekdays.includes(weekdayOf(date)) && date >= rule.validFrom && (rule.validTo === null || date <= rule.validTo)
  );
}

/** Creates the shift rows a rule implies for one week, once. Cancelled rows block re-creation. */
function materialize(companyId: Id, monday: string, tz: string) {
  const s = store();
  for (const rule of s.rules.filter((r) => r.companyId === companyId)) {
    for (const date of weekDates(monday)) {
      if (!ruleApplies(rule, date)) continue;
      if (s.shifts.some((x) => x.ruleId === rule.id && x.date === date)) continue;
      s.shifts.push({
        id: newId("shift"),
        companyId,
        siteId: rule.siteId,
        workerId: rule.workerId,
        date,
        start: rule.start,
        end: rule.end,
        ...shiftInstants(date, rule.start, rule.end, tz),
        note: null,
        ruleId: rule.id,
        cancelledAt: null,
        publishedAt: null,
        publishedWorkerId: null,
        updatedAt: now(),
      });
    }
  }
}

export type WeekData = {
  weekStart: string;
  /** Active shifts, sorted by date then start. */
  shifts: Shift[];
  /** Shifts cancelled since the last publish (workers still need to hear about them). */
  cancelledUnpublished: Shift[];
  publishedAt: string | null;
};

export async function getWeek(companyId: Id, monday: string, tz = DEFAULT_TZ): Promise<WeekData> {
  materialize(companyId, monday, tz);
  const s = store();
  const all = s.shifts.filter((x) => x.companyId === companyId && inWeek(x.date, monday));
  const byTime = (a: Shift, b: Shift) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start);
  return {
    weekStart: monday,
    shifts: all.filter((x) => x.cancelledAt === null).sort(byTime),
    cancelledUnpublished: all
      .filter((x) => x.cancelledAt !== null && x.publishedAt !== null && x.updatedAt > x.publishedAt)
      .sort(byTime),
    publishedAt: s.weeks.find((w) => w.companyId === companyId && w.weekStart === monday)?.publishedAt ?? null,
  };
}

/** True when workers have not yet been told about this version of the shift. */
export function isUnpublished(shift: Shift): boolean {
  return shift.publishedAt === null || shift.updatedAt > shift.publishedAt;
}

function assertRefs(companyId: Id, siteId: Id, workerId: Id | null) {
  const s = store();
  if (!s.sites.some((x) => x.id === siteId && x.companyId === companyId && !x.archivedAt)) {
    throw new Error("site_not_found");
  }
  if (workerId !== null && !s.workers.some((x) => x.id === workerId && x.companyId === companyId && !x.archivedAt)) {
    throw new Error("worker_not_found");
  }
}

function findShift(companyId: Id, shiftId: Id): Shift {
  const shift = store().shifts.find((x) => x.id === shiftId && x.companyId === companyId);
  if (!shift) throw new Error("shift_not_found");
  return shift;
}

export async function createShift(
  companyId: Id,
  input: ShiftInput,
  repeat: RepeatInput | null = null,
  tz = DEFAULT_TZ,
): Promise<Shift> {
  assertRefs(companyId, input.siteId, input.workerId);
  let ruleId: Id | null = null;
  if (repeat) {
    const rule: RecurrenceRule = {
      id: newId("rule"),
      companyId,
      siteId: input.siteId,
      workerId: input.workerId,
      weekdays: [...new Set(repeat.weekdays)].sort() as Weekday[],
      start: input.start,
      end: input.end,
      validFrom: input.date,
      validTo: repeat.until,
    };
    store().rules.push(rule);
    ruleId = rule.id;
  }
  const shift: Shift = {
    id: newId("shift"),
    companyId,
    ...input,
    ...shiftInstants(input.date, input.start, input.end, tz),
    ruleId,
    cancelledAt: null,
    publishedAt: null,
    publishedWorkerId: null,
    updatedAt: now(),
  };
  // A repeat whose weekdays exclude the chosen date still creates this one shift.
  store().shifts.push(shift);
  if (repeat) materialize(companyId, weekStart(input.date), tz);
  return shift;
}

/** Edits one occurrence. A rule-generated shift stays linked so it is not generated twice. */
export async function updateShift(companyId: Id, shiftId: Id, input: ShiftInput, tz = DEFAULT_TZ): Promise<Shift> {
  const shift = findShift(companyId, shiftId);
  assertRefs(companyId, input.siteId, input.workerId);
  Object.assign(shift, input, shiftInstants(input.date, input.start, input.end, tz), { updatedAt: now() });
  return shift;
}

export async function moveShift(companyId: Id, shiftId: Id, input: MoveInput, tz = DEFAULT_TZ): Promise<Shift> {
  const shift = findShift(companyId, shiftId);
  const siteId = input.siteId ?? shift.siteId;
  const workerId = input.workerId === undefined ? shift.workerId : input.workerId;
  assertRefs(companyId, siteId, workerId);
  Object.assign(shift, { siteId, workerId, date: input.date }, shiftInstants(input.date, shift.start, shift.end, tz), {
    updatedAt: now(),
  });
  return shift;
}

/** Cancels one occurrence. A never-published shift is removed; a published one is kept as cancelled so workers can be told. */
export async function cancelShift(companyId: Id, shiftId: Id): Promise<void> {
  const shift = findShift(companyId, shiftId);
  if (shift.publishedAt === null && shift.ruleId === null) {
    store().shifts = store().shifts.filter((x) => x.id !== shiftId);
    return;
  }
  shift.cancelledAt = now();
  shift.updatedAt = shift.cancelledAt;
}

/** Stops a rule from this date on (keeps past occurrences). */
export async function endRule(companyId: Id, ruleId: Id, fromDate: string): Promise<void> {
  const s = store();
  const rule = s.rules.find((r) => r.id === ruleId && r.companyId === companyId);
  if (!rule) throw new Error("rule_not_found");
  rule.validTo = addDays(fromDate, -1);
  for (const x of s.shifts) {
    if (x.ruleId === ruleId && x.date >= fromDate && x.cancelledAt === null) {
      x.cancelledAt = now();
      x.updatedAt = x.cancelledAt;
    }
  }
}

/** Marks every shift of the week as published. Returns how many workers' shifts changed. */
/** A shift workers had not heard about, and who heard about it before (null = nobody). */
export type PublishedChange = { shift: Shift; previousWorkerId: Id | null };

export async function publishWeek(
  companyId: Id,
  monday: string,
): Promise<{ changed: number; changes: PublishedChange[]; firstPublish: boolean }> {
  const s = store();
  const firstPublish = !s.weeks.some((w) => w.companyId === companyId && w.weekStart === monday);
  const at = now();
  const changes: PublishedChange[] = [];
  for (const x of s.shifts) {
    if (x.companyId !== companyId || !inWeek(x.date, monday)) continue;
    if (isUnpublished(x)) {
      // A shift cancelled before anyone heard of it needs no message.
      if (!(x.cancelledAt !== null && x.publishedAt === null)) {
        changes.push({ shift: { ...x }, previousWorkerId: x.publishedWorkerId });
      }
    }
    x.publishedAt = at;
    x.publishedWorkerId = x.cancelledAt === null ? x.workerId : null;
    x.updatedAt = x.updatedAt > at ? x.updatedAt : at;
  }
  const changed = changes.length;
  const week: ScheduleWeek = { companyId, weekStart: monday, publishedAt: at };
  s.weeks = s.weeks.filter((w) => !(w.companyId === companyId && w.weekStart === monday)).concat(week);
  return { changed, changes, firstPublish };
}

/** Copies active shifts of one week to the next, skipping rule shifts (the rule already covers them). */
export async function copyWeek(companyId: Id, fromMonday: string, tz = DEFAULT_TZ): Promise<{ copied: number }> {
  const { shifts } = await getWeek(companyId, fromMonday, tz);
  let copied = 0;
  for (const x of shifts) {
    if (x.ruleId !== null) continue;
    await createShift(
      companyId,
      { siteId: x.siteId, workerId: x.workerId, date: addDays(x.date, 7), start: x.start, end: x.end, note: x.note },
      null,
      tz,
    );
    copied++;
  }
  return { copied };
}

/** Active shifts with a local date in [from, to], generating rule shifts for every week touched. */
export async function listShiftsBetween(companyId: Id, from: string, to: string, tz = DEFAULT_TZ): Promise<Shift[]> {
  for (let monday = weekStart(from); monday <= to; monday = addDays(monday, 7)) materialize(companyId, monday, tz);
  return store().shifts.filter(
    (x) => x.companyId === companyId && x.cancelledAt === null && x.date >= from && x.date <= to,
  );
}
