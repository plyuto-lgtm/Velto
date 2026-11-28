"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { stripMetadata } from "@/lib/strip-exif";
import { absenceInput } from "@/lib/validation/cover";

import * as cover from "../repo/cover";
import * as repo from "../repo/worker-app";
import { requireWorker, setWorkerCookie } from "../worker-session";
import { type ActionState, fromError } from "./result";

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

/** Join: token from the link, language picked, notice accepted. */
export async function joinAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = z
    .object({ token: z.string().min(20).max(100), language: z.enum(["pt-PT", "en"]), accept: z.literal("on") })
    .safeParse({ token: fd.get("token"), language: fd.get("language"), accept: fd.get("accept") });
  if (!parsed.success) return { ok: false, error: "accept_required" };
  try {
    const { deviceToken, expiresAt } = await repo.acceptInvite(parsed.data.token, parsed.data.language);
    await setWorkerCookie(deviceToken, expiresAt);
  } catch (e) {
    return fromError(e);
  }
  redirect("/w");
}

async function readPhoto(file: FormDataEntryValue | null, companyId: string): Promise<string | null> {
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_PHOTO_BYTES) throw new Error("photo_too_big");
  const { mime, bytes } = stripMetadata(new Uint8Array(await file.arrayBuffer()));
  return repo.savePhoto(companyId, mime, bytes);
}

/** QR scan confirm: check in or out at the site behind the QR token. */
export async function scanAction(
  qrToken: string,
  deviceTime: string | null,
): Promise<ActionState & { type?: "in" | "out" }> {
  const { companyId, workerId } = await requireWorker();
  const site = await repo.siteByQrToken(qrToken);
  if (!site || site.companyId !== companyId) return { ok: false, error: "qr_invalid" };
  const time = deviceTime && !Number.isNaN(Date.parse(deviceTime)) ? new Date(deviceTime).toISOString() : null;
  try {
    const { event } = await repo.scanAtSite(companyId, workerId, site.id, time);
    revalidatePath("/w");
    return { ok: true, type: event.type, id: event.id };
  } catch (e) {
    return fromError(e);
  }
}

/** Fields: shiftId, itemId, photo (file, required when the task says so). */
export async function completeTaskAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { companyId, workerId } = await requireWorker();
  try {
    const photoId = await readPhoto(fd.get("photo"), companyId);
    await repo.completeTask(companyId, workerId, String(fd.get("shiftId")), String(fd.get("itemId")), photoId);
    revalidatePath("/w");
    return { ok: true };
  } catch (e) {
    return fromError(e);
  }
}

/** Fields: siteId, shiftId (optional), text, photo (optional). */
export async function reportIssueAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { companyId, workerId } = await requireWorker();
  const text = String(fd.get("text") ?? "").trim();
  if (text.length < 2) return { ok: false, fieldErrors: { text: "too_small" } };
  try {
    const photoId = await readPhoto(fd.get("photo"), companyId);
    const shiftId = String(fd.get("shiftId") ?? "") || null;
    await repo.reportIssue(companyId, workerId, {
      siteId: String(fd.get("siteId")),
      shiftId,
      text: text.slice(0, 1000),
      photoId,
    });
    revalidatePath("/app/issues");
    return { ok: true };
  } catch (e) {
    return fromError(e);
  }
}

/** "Can't come": fields shiftId, reason, note. */
export async function reportAbsenceAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { workerId, companyId } = await requireWorker();
  const parsed = absenceInput.safeParse({
    shiftId: String(fd.get("shiftId") ?? ""),
    reason: String(fd.get("reason") ?? ""),
    note: String(fd.get("note") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: "invalid_input" };
  try {
    await cover.reportAbsence(companyId, { ...parsed.data, workerId, actor: `worker:${workerId}` });
  } catch (e) {
    return fromError(e);
  }
  revalidatePath("/w");
  revalidatePath("/w/week");
  redirect("/w/absence/sent");
}

/** Yes/No on a replacement offer link. The token is the proof; no device session needed. */
export async function answerOfferAction(
  token: string,
  accept: boolean,
): Promise<ActionState & { status?: "pending" | "accepted" | "declined" | "too_late" }> {
  if (typeof token !== "string" || token.length < 20 || token.length > 100)
    return { ok: false, error: "offer_invalid" };
  try {
    const { status } = await cover.answerOffer(token, accept === true);
    revalidatePath(`/w/offer/${token}`);
    return { ok: true, status };
  } catch (e) {
    return fromError(e);
  }
}
