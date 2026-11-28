"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { useErrorMessage } from "@/lib/error-messages";
import { joinAction } from "@/server/actions/worker-app";
import { initialActionState } from "@/server/actions/result";
import type { WorkerLanguage } from "@/server/types";

const languages: { value: WorkerLanguage; label: string }[] = [
  { value: "pt-PT", label: "🇵🇹 Português" },
  { value: "en", label: "🇬🇧 English" },
];

const bullets = ["bullet1", "bullet2", "bullet3", "bullet4", "bullet5"] as const;

export function JoinForm({
  token,
  firstName,
  defaultLanguage,
  noticeVersion,
}: {
  token: string;
  firstName: string;
  defaultLanguage: WorkerLanguage;
  noticeVersion: string;
}) {
  const t = useTranslations("worker.join");
  const errorMessage = useErrorMessage();
  const [state, action, pending] = useActionState(joinAction, initialActionState);
  const error = errorMessage(state.error);

  return (
    <form action={action} className="flex min-h-dvh flex-col gap-5 p-4">
      <input type="hidden" name="token" value={token} />
      <h1 className="text-2xl font-semibold">{t("greeting", { name: firstName })}</h1>
      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="sr-only">{t("language")}</legend>
        {languages.map((l) => (
          <label key={l.value} className="relative">
            <input
              type="radio"
              name="language"
              value={l.value}
              defaultChecked={l.value === defaultLanguage}
              className="peer sr-only"
            />
            <span className="border-border peer-checked:border-primary peer-checked:bg-accent peer-focus-visible:ring-ring/50 flex h-14 items-center justify-center rounded-lg border-2 text-base font-medium peer-focus-visible:ring-[3px]">
              {l.label}
            </span>
          </label>
        ))}
      </fieldset>
      <section className="border-border rounded-lg border p-4" aria-labelledby="notice-title">
        <h2 id="notice-title" className="text-base font-semibold">
          {t("privacy")}
        </h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm">
          {bullets.map((b) => (
            <li key={b}>{t(b)}</li>
          ))}
        </ul>
        <p className="text-muted-foreground mt-3 text-xs">{t("version", { version: noticeVersion })}</p>
      </section>
      <label className="flex min-h-14 items-center gap-3 text-base font-medium">
        <input type="checkbox" name="accept" required className="accent-primary size-7 shrink-0" />
        {t("accept")}
      </label>
      {error ? (
        <p role="alert" className="text-destructive text-sm font-medium">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="touch" className="mt-auto w-full" disabled={pending}>
        {t("start")}
      </Button>
    </form>
  );
}
