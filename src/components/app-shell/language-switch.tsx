"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";

import { LOCALES } from "@/i18n/config";
import { cn } from "@/lib/utils";
import { setLocaleAction } from "@/server/actions/locale";

const SHORT = { "pt-PT": "PT", en: "EN" } as const;

export function LanguageSwitch() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const [pending, start] = useTransition();

  return (
    <div role="group" aria-label={t("language")} className="bg-accent/60 inline-flex rounded-full p-0.5">
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={l === locale}
          disabled={pending}
          onClick={() => start(() => setLocaleAction(l))}
          className={cn(
            "focus-visible:ring-ring/50 h-6 rounded-full px-2.5 text-xs font-medium outline-none focus-visible:ring-[3px]",
            l === locale ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {SHORT[l]}
        </button>
      ))}
    </div>
  );
}
