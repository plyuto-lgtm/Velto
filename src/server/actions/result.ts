import type { z } from "zod";

/** Shape returned by every form server action; pairs with React's useActionState. */
export type ActionState = {
  ok: boolean;
  /** Field name -> error code (e.g. "too_small", "invalid_nif"). Callers map codes to i18n text. */
  fieldErrors?: Record<string, string>;
  /** Non-field error code. */
  error?: string;
  /** Id of a created entity, when relevant. */
  id?: string;
};

export const initialActionState: ActionState = { ok: false };

export function fromZodError(error: z.ZodError): ActionState {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_");
    fieldErrors[key] ??= issue.message.startsWith("invalid_") ? issue.message : issue.code;
  }
  return { ok: false, fieldErrors };
}

export function fromError(e: unknown): ActionState {
  return { ok: false, error: e instanceof Error ? e.message : "unknown" };
}
