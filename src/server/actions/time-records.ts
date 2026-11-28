"use server";

import { revalidatePath } from "next/cache";

import { addEventInput, correctionInput } from "@/lib/validation/time-record";

import * as repo from "../repo/time-records";
import { requireOwner } from "../session";
import { type ActionState, fromError, fromZodError } from "./result";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");

function done(): ActionState {
  revalidatePath("/app/time");
  revalidatePath("/app");
  return { ok: true };
}

/** Fields: eventId, date, time, reason. Adds a correction event; never edits the original. */
export async function correctEventAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { companyId, userId } = await requireOwner();
  const parsed = correctionInput.safeParse({
    eventId: str(fd, "eventId"),
    date: str(fd, "date"),
    time: str(fd, "time"),
    reason: str(fd, "reason"),
  });
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    const { eventId, ...input } = parsed.data;
    await repo.correctEvent(companyId, eventId, input, `owner:${userId}`);
    return done();
  } catch (e) {
    return fromError(e);
  }
}

/** Fields: workerId, siteId, shiftId (optional), type, date, time, reason. */
export async function addEventAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { companyId, userId } = await requireOwner();
  const parsed = addEventInput.safeParse({
    workerId: str(fd, "workerId"),
    siteId: str(fd, "siteId"),
    shiftId: str(fd, "shiftId"),
    type: str(fd, "type"),
    date: str(fd, "date"),
    time: str(fd, "time"),
    reason: str(fd, "reason"),
  });
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    await repo.addEvent(companyId, parsed.data, `owner:${userId}`);
    return done();
  } catch (e) {
    return fromError(e);
  }
}
