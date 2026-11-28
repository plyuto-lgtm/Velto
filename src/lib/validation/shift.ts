import { z } from "zod";

import { isLocalDate, isLocalTime } from "@/lib/time";

const localDate = z.string().refine(isLocalDate, { message: "invalid_date" });
const localTime = z.string().refine(isLocalTime, { message: "invalid_time" });

export const shiftInput = z
  .object({
    siteId: z.string().trim().min(1),
    /** Empty = uncovered shift. */
    workerId: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : v))
      .nullable(),
    date: localDate,
    start: localTime,
    end: localTime,
    note: z
      .string()
      .trim()
      .max(300)
      .transform((v) => (v === "" ? null : v))
      .nullable(),
  })
  .refine((v) => v.start !== v.end, { message: "same_start_end", path: ["end"] });

export const repeatInput = z.object({
  weekdays: z.array(z.coerce.number().int().min(1).max(7)).min(1),
  until: z
    .string()
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .refine((v) => v === null || isLocalDate(v), { message: "invalid_date" }),
});

export const moveInput = z.object({
  date: localDate,
  siteId: z.string().min(1).optional(),
  /** null moves the shift to the uncovered row. */
  workerId: z.string().min(1).nullable().optional(),
});

export type ShiftInput = z.infer<typeof shiftInput>;
export type RepeatInput = z.infer<typeof repeatInput>;
export type MoveInput = z.infer<typeof moveInput>;
