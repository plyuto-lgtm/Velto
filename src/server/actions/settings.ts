"use server";

import { revalidatePath } from "next/cache";

import { settingsInput } from "@/lib/validation/settings";

import { updateSettings } from "../repo/settings";
import { requireOwner } from "../session";
import { type ActionState, fromError, fromZodError } from "./result";

/** Form fields: name, quietStart, quietEnd, reminderTime, smsFallback ("on"), lateThresholdMin. */
export async function updateSettingsAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { companyId } = await requireOwner();
  const parsed = settingsInput.safeParse({
    name: String(fd.get("name") ?? ""),
    quietStart: String(fd.get("quietStart") ?? ""),
    quietEnd: String(fd.get("quietEnd") ?? ""),
    reminderTime: String(fd.get("reminderTime") ?? ""),
    smsFallback: fd.get("smsFallback") === "on",
    lateThresholdMin: String(fd.get("lateThresholdMin") ?? ""),
  });
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    await updateSettings(companyId, parsed.data);
    revalidatePath("/app/settings");
    return { ok: true };
  } catch (e) {
    return fromError(e);
  }
}
