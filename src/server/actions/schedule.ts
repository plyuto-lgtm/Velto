"use server";

import { revalidatePath } from "next/cache";

import { addDays, isLocalDate } from "@/lib/time";
import { moveInput, repeatInput, shiftInput } from "@/lib/validation/shift";

import { notifyPublished } from "../messaging/notify";
import * as repo from "../repo/schedule";
import { requireOwner } from "../session";
import { type ActionState, fromError, fromZodError } from "./result";

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "");
const done = (id?: string): ActionState => {
  revalidatePath("/app/schedule");
  return { ok: true, id };
};

function parseShift(fd: FormData) {
  return shiftInput.safeParse({
    siteId: str(fd, "siteId"),
    workerId: str(fd, "workerId"),
    date: str(fd, "date"),
    start: str(fd, "start"),
    end: str(fd, "end"),
    note: str(fd, "note"),
  });
}

/** Form fields: siteId, workerId ("" = uncovered), date, start, end, note; repeat="on" + weekdays[] + until for recurring. */
export async function createShiftAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { companyId } = await requireOwner();
  const parsed = parseShift(fd);
  if (!parsed.success) return fromZodError(parsed.error);
  let repeat = null;
  if (fd.get("repeat") === "on") {
    const r = repeatInput.safeParse({ weekdays: fd.getAll("weekdays").map(String), until: str(fd, "until") });
    if (!r.success) return fromZodError(r.error);
    repeat = r.data;
  }
  try {
    const shift = await repo.createShift(companyId, parsed.data, repeat);
    return done(shift.id);
  } catch (e) {
    return fromError(e);
  }
}

export async function updateShiftAction(shiftId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const { companyId } = await requireOwner();
  const parsed = parseShift(fd);
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    await repo.updateShift(companyId, shiftId, parsed.data);
    return done(shiftId);
  } catch (e) {
    return fromError(e);
  }
}

/** Drag and drop: new date and, depending on the grid view, a new site or worker (null = uncovered). */
export async function moveShiftAction(
  shiftId: string,
  target: { date: string; siteId?: string; workerId?: string | null },
): Promise<ActionState> {
  const { companyId } = await requireOwner();
  const parsed = moveInput.safeParse(target);
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    await repo.moveShift(companyId, shiftId, parsed.data);
    return done(shiftId);
  } catch (e) {
    return fromError(e);
  }
}

export async function cancelShiftAction(shiftId: string): Promise<ActionState> {
  const { companyId } = await requireOwner();
  try {
    await repo.cancelShift(companyId, shiftId);
    return done();
  } catch (e) {
    return fromError(e);
  }
}

/** Stops the recurring rule from this shift's date on. */
export async function endRuleAction(ruleId: string, fromDate: string): Promise<ActionState> {
  const { companyId } = await requireOwner();
  if (!isLocalDate(fromDate)) return { ok: false, error: "invalid_date" };
  try {
    await repo.endRule(companyId, ruleId, fromDate);
    return done();
  } catch (e) {
    return fromError(e);
  }
}

export async function publishWeekAction(
  weekStart: string,
): Promise<ActionState & { changed?: number; messaged?: number }> {
  const { companyId } = await requireOwner();
  if (!isLocalDate(weekStart)) return { ok: false, error: "invalid_date" };
  const result = await repo.publishWeek(companyId, weekStart);
  const messaged = await notifyPublished(companyId, result);
  return { ...done(), changed: result.changed, messaged };
}

export async function copyPreviousWeekAction(weekStart: string): Promise<ActionState & { copied?: number }> {
  const { companyId } = await requireOwner();
  if (!isLocalDate(weekStart)) return { ok: false, error: "invalid_date" };
  const { copied } = await repo.copyWeek(companyId, addDays(weekStart, -7));
  return { ...done(), copied };
}
