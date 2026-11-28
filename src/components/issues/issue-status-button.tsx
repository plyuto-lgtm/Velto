"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { CheckCircle2, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useErrorMessage } from "@/lib/error-messages";
import { setIssueStatusAction } from "@/server/actions/issues";

export function IssueStatusButton({
  issueId,
  status,
  nextHref,
}: {
  issueId: string;
  status: "open" | "resolved";
  /** Where to go after success (e.g. the neighbouring issue) instead of just refreshing. */
  nextHref?: string;
}) {
  const t = useTranslations("issues");
  const errorMessage = useErrorMessage();
  const [pending, start] = useTransition();
  const router = useRouter();
  const next = status === "open" ? "resolved" : "open";
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await setIssueStatusAction(issueId, next);
          if (res.ok) {
            if (nextHref) router.replace(nextHref, { scroll: false });
            else router.refresh();
          } else toast.error(errorMessage(res.error) ?? "");
        })
      }
    >
      {status === "open" ? <CheckCircle2 aria-hidden="true" /> : <RotateCcw aria-hidden="true" />}
      {status === "open" ? t("resolve") : t("reopen")}
    </Button>
  );
}
