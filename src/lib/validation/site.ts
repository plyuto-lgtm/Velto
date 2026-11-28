import { z } from "zod";

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

/** Portuguese NIF: 9 digits with a mod-11 check digit. */
export function isValidNif(value: string): boolean {
  if (!/^\d{9}$/.test(value)) return false;
  const digits = value.split("").map(Number);
  const sum = digits.slice(0, 8).reduce((acc, d, i) => acc + d * (9 - i), 0);
  const check = 11 - (sum % 11);
  return digits[8] === (check >= 10 ? 0 : check);
}

export const clientInput = z.object({
  name: text(120),
  nif: optionalText(9).refine((v) => v === null || isValidNif(v), { message: "invalid_nif" }),
  contact: optionalText(200),
});

export const siteInput = z.object({
  clientId: z.string().trim().min(1),
  name: text(120),
  address: text(300),
  contractHoursMonth: z.coerce.number().min(0).max(2000),
  accessNotes: optionalText(2000),
});

export const checklistItemInput = z.object({
  zone: text(80),
  task: text(200),
  photoRequired: z.coerce.boolean(),
});

export type ClientInput = z.infer<typeof clientInput>;
export type SiteInput = z.infer<typeof siteInput>;
export type ChecklistItemInput = z.infer<typeof checklistItemInput>;
