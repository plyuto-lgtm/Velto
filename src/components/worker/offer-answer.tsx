"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Heart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useErrorMessage } from "@/lib/error-messages";
import { answerOfferAction } from "@/server/actions/worker-app";

export type OfferResult = "accepted" | "declined" | "too_late";

export function OfferResultView({ status }: { status: OfferResult }) {
  const t = useTranslations("worker.offer");
  if (status === "accepted") {
    return (
      <div className="flex flex-col items-center gap-6 text-center">
        <CheckCircle2 aria-hidden className="text-primary size-20" />
        <p className="text-xl font-semibold">{t("accepted")}</p>
        <Button asChild size="touch" className="w-full">
          <Link href="/w">{t("viewDay")}</Link>
        </Button>
      </div>
    );
  }
  const Icon = status === "declined" ? Heart : Clock;
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <span className="bg-muted text-muted-foreground flex size-20 items-center justify-center rounded-full">
        <Icon aria-hidden className="size-10" />
      </span>
      <p className="text-xl font-semibold">{status === "declined" ? t("declined") : t("covered")}</p>
    </div>
  );
}

export function OfferAnswer({ token }: { token: string }) {
  const t = useTranslations("worker.offer");
  const errorMessage = useErrorMessage();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<OfferResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  function answer(accept: boolean) {
    setError(null);
    startTransition(async () => {
      try {
        const res = await answerOfferAction(token, accept);
        if (res.ok && res.status && res.status !== "pending") setResult(res.status);
        else setError(errorMessage(res.error) ?? errorMessage("unknown") ?? null);
      } catch {
        setError(errorMessage("unknown") ?? null);
      }
    });
  }

  if (result) return <OfferResultView status={result} />;

  return (
    <div className="flex flex-col gap-3">
      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
      <Button size="touch" className="w-full" disabled={pending} onClick={() => answer(true)}>
        {t("accept")}
      </Button>
      <Button size="touch" variant="outline" className="w-full" disabled={pending} onClick={() => answer(false)}>
        {t("decline")}
      </Button>
    </div>
  );
}
