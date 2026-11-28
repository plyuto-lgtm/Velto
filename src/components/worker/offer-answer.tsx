"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Heart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/error-messages";
import { answerOfferAction } from "@/server/actions/worker-app";

export type OfferResult = "accepted" | "declined" | "too_late";

export function OfferResultView({ status }: { status: OfferResult }) {
  if (status === "accepted") {
    return (
      <div className="flex flex-col items-center gap-6 text-center">
        <CheckCircle2 aria-hidden className="text-primary size-20" />
        <p className="text-xl font-semibold">O turno é seu</p> {/* i18n */}
        <Button asChild size="touch" className="w-full">
          <Link href="/w">Ver o meu dia {/* i18n */}</Link>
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
      <p className="text-xl font-semibold">
        {status === "declined" ? "Obrigado pela resposta" : "Este turno já foi coberto. Obrigado!"} {/* i18n */}
      </p>
    </div>
  );
}

export function OfferAnswer({ token }: { token: string }) {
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
        Sim, aceito {/* i18n */}
      </Button>
      <Button size="touch" variant="outline" className="w-full" disabled={pending} onClick={() => answer(false)}>
        Não posso {/* i18n */}
      </Button>
    </div>
  );
}
