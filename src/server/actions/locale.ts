"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { LOCALE_COOKIE, LOCALES } from "@/i18n/config";

const schema = z.enum(LOCALES);

/** Owner's interface language. Stored in a cookie for a year; workers get the language set on their profile. */
export async function setLocaleAction(locale: string): Promise<void> {
  const parsed = schema.safeParse(locale);
  if (!parsed.success) return;
  (await cookies()).set(LOCALE_COOKIE, parsed.data, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  revalidatePath("/", "layout");
}
