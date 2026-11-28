"use server";

import { revalidatePath } from "next/cache";

import { checklistItemInput, clientInput, siteInput } from "@/lib/validation/site";

import * as repo from "../repo/sites";
import { requireOwner } from "../session";
import { type ActionState, fromError, fromZodError } from "./result";

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "");

export async function createClientAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { companyId } = await requireOwner();
  const parsed = clientInput.safeParse({ name: str(fd, "name"), nif: str(fd, "nif"), contact: str(fd, "contact") });
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    const client = await repo.createClient(companyId, parsed.data);
    revalidatePath("/app/sites");
    return { ok: true, id: client.id };
  } catch (e) {
    return fromError(e);
  }
}

function parseSite(fd: FormData) {
  return siteInput.safeParse({
    clientId: str(fd, "clientId"),
    name: str(fd, "name"),
    address: str(fd, "address"),
    contractHoursMonth: str(fd, "contractHoursMonth"),
    accessNotes: str(fd, "accessNotes"),
  });
}

export async function createSiteAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { companyId } = await requireOwner();
  const parsed = parseSite(fd);
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    const site = await repo.createSite(companyId, parsed.data);
    revalidatePath("/app/sites");
    return { ok: true, id: site.id };
  } catch (e) {
    return fromError(e);
  }
}

export async function updateSiteAction(siteId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const { companyId } = await requireOwner();
  const parsed = parseSite(fd);
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    await repo.updateSite(companyId, siteId, parsed.data);
    revalidatePath("/app/sites");
    revalidatePath(`/app/sites/${siteId}`);
    return { ok: true, id: siteId };
  } catch (e) {
    return fromError(e);
  }
}

export async function archiveSiteAction(siteId: string): Promise<ActionState> {
  const { companyId } = await requireOwner();
  try {
    await repo.archiveSite(companyId, siteId);
    revalidatePath("/app/sites");
    return { ok: true };
  } catch (e) {
    return fromError(e);
  }
}

export async function rotateQrTokenAction(siteId: string): Promise<ActionState> {
  const { companyId } = await requireOwner();
  try {
    await repo.rotateQrToken(companyId, siteId);
    revalidatePath(`/app/sites/${siteId}`);
    return { ok: true };
  } catch (e) {
    return fromError(e);
  }
}

export async function addChecklistItemAction(siteId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const { companyId } = await requireOwner();
  const parsed = checklistItemInput.safeParse({
    zone: str(fd, "zone"),
    task: str(fd, "task"),
    photoRequired: fd.get("photoRequired") === "on",
  });
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    const item = await repo.addChecklistItem(companyId, siteId, parsed.data);
    revalidatePath(`/app/sites/${siteId}`);
    return { ok: true, id: item.id };
  } catch (e) {
    return fromError(e);
  }
}

export async function removeChecklistItemAction(siteId: string, itemId: string): Promise<ActionState> {
  const { companyId } = await requireOwner();
  await repo.removeChecklistItem(companyId, itemId);
  revalidatePath(`/app/sites/${siteId}`);
  return { ok: true };
}

export async function moveChecklistItemAction(siteId: string, itemId: string, direction: -1 | 1): Promise<ActionState> {
  const { companyId } = await requireOwner();
  try {
    await repo.moveChecklistItem(companyId, itemId, direction);
    revalidatePath(`/app/sites/${siteId}`);
    return { ok: true };
  } catch (e) {
    return fromError(e);
  }
}
