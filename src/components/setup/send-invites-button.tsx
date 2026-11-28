"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/error-messages";
import { sendAllInvitesAction } from "@/server/actions/import";

export function SendInvitesButton({ pending }: { pending: number }) {
  const router = useRouter();
  const [busy, start] = useTransition();

  function send() {
    start(async () => {
      const res = await sendAllInvitesAction();
      if (!res.ok) {
        toast.error(errorMessage(res.error));
        return;
      }
      toast.success(`${res.sent ?? 0} convites enviados`); // i18n
      router.refresh();
    });
  }

  return (
    <Button onClick={send} disabled={busy || pending === 0}>
      {busy ? "A enviar…" : `Enviar convites (${pending})`}
    </Button>
  );
}
