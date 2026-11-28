import { z } from "zod";

export const absenceReason = z.enum(["sick", "family", "transport", "other"]);

export const absenceInput = z.object({
  shiftId: z.string().min(1).max(100),
  reason: absenceReason,
  note: z
    .string()
    .trim()
    .max(300)
    .transform((v) => (v === "" ? null : v)),
});

export const offerInput = z.object({
  shiftId: z.string().min(1).max(100),
  workerIds: z.array(z.string().min(1).max(100)).min(1).max(30),
});
