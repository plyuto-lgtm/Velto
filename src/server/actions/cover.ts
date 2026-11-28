"use server";

import { revalidatePath } from "next/cache";

import { absenceReason, offerInput } from "@/lib/validation/cover";

import * as repo from "../repo/cover";
import { requireOwner } from "../session";
import { store } from "../mock-store";
import { type ActionState, fromError, fromZodError } from "./result";

function done(): ActionState {
  revalidatePath("/app/schedule");
  revalidatePath("/app");
  return { ok: true };
}

/** Owner marks the assigned worker absent for one shift (e.g. they phoned in). */
export async function markAbsentAction(shiftId: string, reason: string): Promise<ActionState> {
  const { companyId, userId } = await requireOwner();
  const parsed = absenceReason.safeParse(reason);
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    const shift = store().shifts.find((x) => x.id === shiftId && x.companyId === companyId);
    if (!shift?.workerId) return { ok: false, error: "shift_not_found" };
    await repo.reportAbsence(companyId, {
      workerId: shift.workerId,
      shiftId,
      reason: parsed.data,
      note: null,
      actor: `owner:${userId}`,
    });
    return done();
  } catch (e) {
    return fromError(e);
  }
}

export type CoverInfo = {
  suggestions: {
    workerId: string;
    name: string;
    weekHours: number;
    contractHoursWeek: number;
    underContract: boolean;
    availableThatDay: boolean;
    optIn: boolean;
  }[];
  offers: { workerId: string; name: string; status: string; answeredAt: string | null }[];
  absence: { workerName: string; reason: string; note: string | null; createdAt: string } | null;
};

/** Data for the "cover this shift" panel. */
export async function coverInfoAction(shiftId: string): Promise<ActionState & { info?: CoverInfo }> {
  const { companyId } = await requireOwner();
  try {
    const name = (id: string) => store().workers.find((w) => w.id === id && w.companyId === companyId)?.name ?? "";
    const [suggestions, offers, absences] = await Promise.all([
      repo.suggestReplacements(companyId, shiftId),
      repo.offersFor(companyId, shiftId),
      repo.listAbsences(companyId),
    ]);
    const absence = absences.find((a) => a.shiftId === shiftId) ?? null;
    return {
      ok: true,
      info: {
        // Workers who already have an offer for this shift appear under offers instead.
        suggestions: suggestions
          .filter((x) => !offers.some((o) => o.workerId === x.worker.id))
          .map((x) => ({
            workerId: x.worker.id,
            name: x.worker.name,
            weekHours: x.weekHours,
            contractHoursWeek: x.worker.contractHoursWeek,
            underContract: x.underContract,
            availableThatDay: x.availableThatDay,
            optIn: x.worker.replacementOptIn,
          })),
        offers: offers.map((o) => ({
          workerId: o.workerId,
          name: name(o.workerId),
          status: o.status,
          answeredAt: o.answeredAt,
        })),
        absence: absence
          ? {
              workerName: name(absence.workerId),
              reason: absence.reason,
              note: absence.note,
              createdAt: absence.createdAt,
            }
          : null,
      },
    };
  } catch (e) {
    return fromError(e);
  }
}

export async function sendOffersAction(shiftId: string, workerIds: string[]): Promise<ActionState & { sent?: number }> {
  const { companyId } = await requireOwner();
  const parsed = offerInput.safeParse({ shiftId, workerIds });
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    const sent = await repo.sendOffers(companyId, parsed.data.shiftId, parsed.data.workerIds);
    return { ...done(), sent };
  } catch (e) {
    return fromError(e);
  }
}
