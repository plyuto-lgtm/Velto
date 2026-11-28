"use server";

import { revalidatePath } from "next/cache";

import { workerInput } from "@/lib/validation/worker";

import { createInvite } from "../repo/worker-app";
import * as repo from "../repo/workers";
import { requireOwner } from "../session";
import { type ActionState, fromError, fromZodError } from "./result";

function parseWorker(fd: FormData) {
  return workerInput.safeParse({
    name: String(fd.get("name") ?? ""),
    phone: String(fd.get("phone") ?? ""),
    language: String(fd.get("language") ?? "pt-PT"),
    contractHoursWeek: String(fd.get("contractHoursWeek") ?? ""),
    availability: fd.getAll("availability").map(String),
  });
}

export async function createWorkerAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { companyId } = await requireOwner();
  const parsed = parseWorker(fd);
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    const worker = await repo.createWorker(companyId, parsed.data);
    revalidatePath("/app/workers");
    return { ok: true, id: worker.id };
  } catch (e) {
    return fromError(e);
  }
}

export async function updateWorkerAction(workerId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const { companyId } = await requireOwner();
  const parsed = parseWorker(fd);
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    await repo.updateWorker(companyId, workerId, parsed.data);
    revalidatePath("/app/workers");
    revalidatePath(`/app/workers/${workerId}`);
    return { ok: true, id: workerId };
  } catch (e) {
    return fromError(e);
  }
}

export async function archiveWorkerAction(workerId: string): Promise<ActionState> {
  const { companyId } = await requireOwner();
  try {
    await repo.archiveWorker(companyId, workerId);
    revalidatePath("/app/workers");
    return { ok: true };
  } catch (e) {
    return fromError(e);
  }
}

export async function sendInviteAction(workerId: string): Promise<ActionState> {
  const { companyId } = await requireOwner();
  try {
    await repo.markInviteSent(companyId, workerId);
    revalidatePath(`/app/workers/${workerId}`);
    revalidatePath("/app/workers");
    return { ok: true };
  } catch (e) {
    return fromError(e);
  }
}

/** Creates a fresh join link for the worker. Until SMS (M4) the owner copies and sends it. */
export async function createInviteLinkAction(workerId: string): Promise<ActionState & { url?: string }> {
  const { companyId } = await requireOwner();
  try {
    const token = await createInvite(companyId, workerId);
    revalidatePath(`/app/workers/${workerId}`);
    revalidatePath("/app/workers");
    const origin = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
    return { ok: true, url: `${origin}/w/join/${token}` };
  } catch (e) {
    return fromError(e);
  }
}
