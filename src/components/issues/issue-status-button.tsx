"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/error-messages";
import { setIssueStatusAction } from "@/server/actions/issues";

export function IssueStatusButton({ issueId, status }: { issueId: string; status: "open" | "resolved" }) {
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
          if (res.ok) router.refresh();
          else toast.error(errorMessage(res.error) ?? "");
        })
      }
    >
      {status === "open" ? <CheckCircle2 aria-hidden="true" /> : <RotateCcw aria-hidden="true" />}
      {status === "open" ? "Resolver" : "Reabrir"} {/* i18n */}
    </Button>
  );
}
