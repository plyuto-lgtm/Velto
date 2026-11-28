import type { ShiftLine } from "@/lib/message-templates";
import { appUrl } from "@/lib/site-url";
import { hoursBetween, weekDates, weekStart, weekdayOf } from "@/lib/time";
import { hashToken, newToken } from "@/lib/tokens";

import { newId, store } from "../mock-store";
import type { Absence, AbsenceReason, Id, ReplacementOffer, Shift, Worker } from "../types";
import { deliverDue, enqueueMessage } from "./messages";

const iso = (ms: number) => new Date(ms).toISOString();

function findShift(companyId: Id, shiftId: Id): Shift {
  const shift = store().shifts.find((x) => x.id === shiftId && x.companyId === companyId);
  if (!shift) throw new Error("shift_not_found");
  return shift;
}

function line(shift: Shift): ShiftLine {
  const site = store().sites.find((x) => x.id === shift.siteId);
  return { date: shift.date, start: shift.start, end: shift.end, siteName: site?.name ?? "" };
}

// ---------- Absences ----------

/**
 * Records that the assigned worker can't do this shift and leaves the shift uncovered.
 * Workers already know the shift, so it stays published: nothing for the owner to re-publish.
 */
export async function reportAbsence(
  companyId: Id,
  input: { workerId: Id; shiftId: Id; reason: AbsenceReason; note: string | null; actor: string },
  now = Date.now(),
): Promise<Absence> {
  const shift = findShift(companyId, input.shiftId);
  if (shift.workerId !== input.workerId || shift.cancelledAt !== null) throw new Error("shift_not_found");
  if (Date.parse(shift.endsAt) <= now) throw new Error("shift_over");
  const absence: Absence = {
    id: newId("absence"),
    companyId,
    workerId: input.workerId,
    shiftId: shift.id,
    reason: input.reason,
    note: input.note,
    actor: input.actor,
    createdAt: iso(now),
  };
  store().absences.push(absence);
  const wasPublished = shift.publishedAt !== null && shift.updatedAt <= shift.publishedAt;
  Object.assign(shift, { workerId: null, updatedAt: iso(now) });
  if (wasPublished) Object.assign(shift, { publishedAt: iso(now), publishedWorkerId: null });
  return absence;
}

export async function listAbsences(companyId: Id, opts: { workerId?: Id } = {}): Promise<Absence[]> {
  return store()
    .absences.filter((a) => a.companyId === companyId && (!opts.workerId || a.workerId === opts.workerId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// ---------- Suggestions ----------

export type Suggestion = {
  worker: Worker;
  /** Hours already planned in the shift's week. */
  weekHours: number;
  /** Planned + this shift stays within contract hours. */
  underContract: boolean;
  availableThatDay: boolean;
};

/**
 * Workers who could take the shift: active, not absent from it, no overlapping shift.
 * Best first: available that weekday, within contract hours, opted in, fewest hours.
 */
export async function suggestReplacements(companyId: Id, shiftId: Id): Promise<Suggestion[]> {
  const s = store();
  const shift = findShift(companyId, shiftId);
  const absent = new Set(s.absences.filter((a) => a.shiftId === shiftId).map((a) => a.workerId));
  const week = weekDates(weekStart(shift.date));
  const active = s.shifts.filter((x) => x.companyId === companyId && x.cancelledAt === null && x.id !== shift.id);
  const hours = hoursBetween(shift.startsAt, shift.endsAt);
  const out: Suggestion[] = [];
  for (const worker of s.workers) {
    if (worker.companyId !== companyId || worker.archivedAt || absent.has(worker.id)) continue;
    const mine = active.filter((x) => x.workerId === worker.id);
    const overlaps = mine.some((x) => x.startsAt < shift.endsAt && shift.startsAt < x.endsAt);
    if (overlaps) continue;
    const weekHours = mine
      .filter((x) => week.includes(x.date))
      .reduce((n, x) => n + hoursBetween(x.startsAt, x.endsAt), 0);
    out.push({
      worker,
      weekHours,
      underContract: weekHours + hours <= worker.contractHoursWeek,
      availableThatDay: worker.availability.includes(weekdayOf(shift.date)),
    });
  }
  const score = (x: Suggestion) =>
    (x.availableThatDay ? 0 : 4) + (x.underContract ? 0 : 2) + (x.worker.replacementOptIn ? 0 : 1);
  return out.sort((a, b) => score(a) - score(b) || a.weekHours - b.weekHours);
}

// ---------- Offers ----------

/** Sends an offer to each worker. Urgent: skips quiet hours for workers who opted in. */
export async function sendOffers(companyId: Id, shiftId: Id, workerIds: Id[], now = Date.now()): Promise<number> {
  const s = store();
  const shift = findShift(companyId, shiftId);
  if (shift.workerId !== null || shift.cancelledAt !== null) throw new Error("shift_covered");
  if (Date.parse(shift.endsAt) <= now) throw new Error("shift_over");
  let sent = 0;
  for (const workerId of new Set(workerIds)) {
    if (!s.workers.some((w) => w.id === workerId && w.companyId === companyId && !w.archivedAt)) {
      throw new Error("worker_not_found");
    }
    if (s.offers.some((o) => o.shiftId === shiftId && o.workerId === workerId && o.status === "pending")) continue;
    const token = newToken();
    s.offers.push({
      id: newId("offer"),
      companyId,
      shiftId,
      workerId,
      tokenHash: hashToken(token),
      status: "pending",
      createdAt: iso(now),
      answeredAt: null,
    });
    await enqueueMessage(
      companyId,
      workerId,
      { kind: "replacement_offer", line: line(shift), url: appUrl(`/w/offer/${token}`) },
      { urgent: true, now },
    );
    sent++;
  }
  await deliverDue(companyId, now);
  return sent;
}

export async function offersFor(companyId: Id, shiftId: Id): Promise<ReplacementOffer[]> {
  return store()
    .offers.filter((o) => o.companyId === companyId && o.shiftId === shiftId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Looks up an offer link without answering it. */
export async function peekOffer(token: string) {
  const s = store();
  const offer = s.offers.find((o) => o.tokenHash === hashToken(token));
  if (!offer) return null;
  const shift = s.shifts.find((x) => x.id === offer.shiftId && x.companyId === offer.companyId);
  const worker = s.workers.find((w) => w.id === offer.workerId && w.companyId === offer.companyId);
  if (!shift || !worker) return null;
  const site = s.sites.find((x) => x.id === shift.siteId) ?? null;
  return { offer, shift, worker, site };
}

/**
 * Answers an offer. The first yes takes the shift; later yeses get "too_late".
 * In Postgres this must be one conditional UPDATE (where worker_id is null) so two yeses can't both win.
 */
export async function answerOffer(
  token: string,
  accept: boolean,
  now = Date.now(),
): Promise<{ status: ReplacementOffer["status"]; shift: Shift }> {
  const found = await peekOffer(token);
  if (!found) throw new Error("offer_invalid");
  const { offer, shift } = found;
  if (offer.status !== "pending") return { status: offer.status, shift };
  offer.answeredAt = iso(now);
  const open = shift.workerId === null && shift.cancelledAt === null && Date.parse(shift.endsAt) > now;
  if (!accept) {
    offer.status = open ? "declined" : "too_late";
    return { status: offer.status, shift };
  }
  if (!open) {
    offer.status = "too_late";
    return { status: offer.status, shift };
  }
  offer.status = "accepted";
  Object.assign(shift, {
    workerId: offer.workerId,
    updatedAt: iso(now),
    publishedAt: iso(now),
    publishedWorkerId: offer.workerId,
  });
  for (const other of store().offers) {
    if (other.shiftId !== shift.id || other.id === offer.id || other.status !== "pending") continue;
    other.status = "too_late";
    await enqueueMessage(offer.companyId, other.workerId, { kind: "replacement_taken", line: line(shift) }, { now });
  }
  await deliverDue(offer.companyId, now);
  return { status: "accepted", shift };
}

/** Upcoming uncovered shifts, soonest first, with their absence and offers. */
export async function openCover(companyId: Id, now = Date.now()) {
  const s = store();
  return s.shifts
    .filter((x) => x.companyId === companyId && x.workerId === null && x.cancelledAt === null)
    .filter((x) => Date.parse(x.endsAt) > now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((shift) => ({
      shift,
      absence: s.absences.filter((a) => a.shiftId === shift.id).at(-1) ?? null,
      offers: s.offers.filter((o) => o.shiftId === shift.id),
    }));
}
