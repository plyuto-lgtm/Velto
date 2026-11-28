import { z } from "zod";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "invalid_date" });
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, { message: "invalid_time" });
const reason = z.string().trim().min(3, { message: "reason_required" }).max(200);

export const correctionInput = z.object({ eventId: z.string().min(1).max(100), date, time, reason });

export const addEventInput = z.object({
  workerId: z.string().min(1).max(100),
  siteId: z.string().min(1).max(100),
  shiftId: z
    .string()
    .max(100)
    .transform((v) => (v === "" ? null : v)),
  type: z.enum(["in", "out"]),
  date,
  time,
  reason,
});
