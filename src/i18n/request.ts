import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";

import en from "@/messages/en";
import pt from "@/messages/pt-PT";
import { getWorker } from "@/server/worker-session";

import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, localeFromHeader, type Locale } from "./config";

const MESSAGES = { "pt-PT": pt, en } as const;

/**
 * Locale without URL prefixes:
 * a worker's phone uses the language the owner set for that worker;
 * otherwise the language picked in the app (cookie), then the browser, then PT-PT.
 */
async function resolveLocale(): Promise<Locale> {
  const worker = await getWorker();
  if (worker) return worker.worker.language;
  const cookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(cookie)) return cookie;
  return localeFromHeader((await headers()).get("accept-language")) ?? DEFAULT_LOCALE;
}

export default getRequestConfig(async () => {
  const locale = await resolveLocale();
  return { locale, messages: MESSAGES[locale], timeZone: "Europe/Lisbon" };
});
