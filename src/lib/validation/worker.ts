import { z } from "zod";

/** Portuguese mobile or any E.164 number. Normalised to E.164. */
export const phoneSchema = z
  .string()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .transform((v) => (/^9\d{8}$/.test(v) ? `+351${v}` : v))
  .refine((v) => /^\+[1-9]\d{7,14}$/.test(v), { message: "invalid_phone" });

export const workerInput = z.object({
  name: z.string().trim().min(1).max(120),
  phone: phoneSchema,
  language: z.enum(["pt-PT", "en"]),
  contractHoursWeek: z.coerce.number().min(0).max(60),
  availability: z.array(z.coerce.number().int().min(1).max(7)).max(7),
  channel: z.enum(["whatsapp", "sms"]).default("whatsapp"),
  replacementOptIn: z.boolean().default(false),
});

type ParsedWorker = z.infer<typeof workerInput>;
/** Channel and opt-in have defaults, so callers may leave them out. */
export type WorkerInput = Omit<ParsedWorker, "channel" | "replacementOptIn"> &
  Partial<Pick<ParsedWorker, "channel" | "replacementOptIn">>;
