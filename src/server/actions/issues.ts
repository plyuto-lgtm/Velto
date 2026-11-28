"use server";

import { revalidatePath } from "next/cache";

import { setIssueStatus } from "../repo/worker-app";
import { requireOwner } from "../session";
import { type ActionState, fromError } from "./result";

export async function setIssueStatusAction(issueId: string, status: "open" | "resolved"): Promise<ActionState> {
  const { companyId } = await requireOwner();
  try {
    await setIssueStatus(companyId, issueId, status);
    revalidatePath("/app/issues");
    return { ok: true };
  } catch (e) {
    return fromError(e);
  }
}
