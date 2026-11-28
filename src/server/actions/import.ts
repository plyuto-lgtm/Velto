"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { appUrl } from "@/lib/site-url";

import { applyImport, type Preview, previewImport } from "../import/import";
import { notifyInvite } from "../messaging/notify";
import { createInvite } from "../repo/worker-app";
import { store } from "../mock-store";
import { requireOwner } from "../session";
import { type ActionState, fromError } from "./result";

const input = z.object({
  kind: z.enum(["sites", "workers", "schedule"]),
  // CSV text read in the browser. 1 MB is far more than 500 rows.
  text: z.string().min(1).max(1_000_000),
});

export async function previewImportAction(kind: string, text: string): Promise<ActionState & { preview?: Preview }> {
  const { companyId } = await requireOwner();
  const parsed = input.safeParse({ kind, text });
  if (!parsed.success) return { ok: false, error: "import_file" };
  return { ok: true, preview: await previewImport(companyId, parsed.data.kind, parsed.data.text) };
}

export async function applyImportAction(
  kind: string,
  text: string,
): Promise<ActionState & { created?: number; skipped?: number }> {
  const { companyId } = await requireOwner();
  const parsed = input.safeParse({ kind, text });
  if (!parsed.success) return { ok: false, error: "import_file" };
  try {
    const result = await applyImport(companyId, parsed.data.kind, parsed.data.text);
    for (const p of ["/app/sites", "/app/workers", "/app/schedule", "/app/setup", "/app"]) revalidatePath(p);
    return { ok: true, ...result };
  } catch (e) {
    return fromError(e);
  }
}

/** Sends the join link to every worker who never got one. */
export async function sendAllInvitesAction(): Promise<ActionState & { sent?: number }> {
  const { companyId } = await requireOwner();
  try {
    const pending = store().workers.filter(
      (w) => w.companyId === companyId && !w.archivedAt && w.inviteStatus === "not_sent",
    );
    for (const w of pending) {
      const token = await createInvite(companyId, w.id);
      await notifyInvite(companyId, w.id, appUrl(`/w/join/${token}`));
    }
    revalidatePath("/app/workers");
    revalidatePath("/app/setup");
    return { ok: true, sent: pending.length };
  } catch (e) {
    return fromError(e);
  }
}
