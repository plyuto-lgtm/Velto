import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";

import type messages from "@/messages/pt-PT";

type ErrorKey = keyof typeof messages.errors;

/** Client components: `const errorMessage = useErrorMessage();` then `errorMessage(code)`. */
export function useErrorMessage(): (code: string | undefined) => string | undefined {
  const t = useTranslations("errors");
  return (code) => (code ? (t.has(code as ErrorKey) ? t(code as ErrorKey) : t("unknown")) : undefined);
}

/** Server components and route handlers. */
export async function getErrorMessage(): Promise<(code: string | undefined) => string | undefined> {
  const t = await getTranslations("errors");
  return (code) => (code ? (t.has(code as ErrorKey) ? t(code as ErrorKey) : t("unknown")) : undefined);
}
