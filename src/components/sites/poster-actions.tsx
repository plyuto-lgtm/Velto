"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Printer, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { rotateQrTokenAction } from "@/server/actions/sites";

export function PrintButton() {
  return (
    <Button type="button" onClick={() => window.print()}>
      <Printer aria-hidden /> {/* i18n */}Imprimir
    </Button>
  );
}

export function RotateQrButton({ siteId }: { siteId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  function onClick() {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    startTransition(async () => {
      const res = await rotateQrTokenAction(siteId);
      setConfirming(false);
      setError(!res.ok);
      if (res.ok) router.refresh();
    });
  }

  return (
    <Button
      type="button"
      variant={confirming ? "destructive" : "outline"}
      disabled={pending}
      onClick={onClick}
      onBlur={() => setConfirming(false)}
    >
      <RefreshCw aria-hidden />
      {/* i18n */}
      {error
        ? "Erro. Tentar de novo"
        : confirming
          ? "Confirmar: os cartazes antigos deixam de funcionar"
          : "Gerar novo código"}
    </Button>
  );
}
