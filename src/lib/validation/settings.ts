import { z } from "zod";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, { message: "invalid_time" });

export const settingsInput = z.object({
  name: z.string().trim().min(1).max(120),
  quietStart: time,
  quietEnd: time,
  reminderTime: time,
  smsFallback: z.boolean(),
  lateThresholdMin: z.coerce.number().int().min(0).max(120),
});
