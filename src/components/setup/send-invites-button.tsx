"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useErrorMessage } from "@/lib/error-messages";
import { sendAllInvitesAction } from "@/server/actions/import";

export function SendInvitesButton({ pending }: { pending: number }) {
  const t = useTranslations("setup.invites");
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const [busy, start] = useTransition();

  function send() {
    start(async () => {
      const res = await sendAllInvitesAction();
      if (!res.ok) {
        toast.error(errorMessage(res.error));
        return;
      }
      toast.success(t("sent", { count: res.sent ?? 0 }));
      router.refresh();
    });
  }

  return (
    <Button onClick={send} disabled={busy || pending === 0}>
      {busy ? t("sending") : t("send", { count: pending })}
    </Button>
  );
}
