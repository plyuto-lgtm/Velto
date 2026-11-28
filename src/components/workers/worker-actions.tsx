"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Archive, MoreHorizontal, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { errorMessage } from "@/lib/error-messages";
import { archiveWorkerAction, sendInviteAction } from "@/server/actions/workers";
import type { InviteStatus } from "@/server/types";

export function SendInviteButton({ workerId, status }: { workerId: string; status: InviteStatus }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  if (status === "joined") return null;
  return (
    <Button
      variant={status === "not_sent" ? "default" : "outline"}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await sendInviteAction(workerId);
          if (res.ok) {
            toast.success("Convite enviado"); // i18n
            router.refresh();
          } else toast.error(errorMessage(res.error) ?? "");
        })
      }
    >
      <Send aria-hidden="true" />
      {status === "not_sent" ? "Enviar convite" : "Reenviar convite"} {/* i18n */}
    </Button>
  );
}

export function WorkerMenu({ workerId }: { workerId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Mais ações" /* i18n */ disabled={pending}>
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          variant="destructive"
          onSelect={() =>
            start(async () => {
              const res = await archiveWorkerAction(workerId);
              if (res.ok) {
                toast.success("Trabalhador arquivado"); // i18n
                router.push("/app/workers");
              } else toast.error(errorMessage(res.error) ?? "");
            })
          }
        >
          <Archive aria-hidden="true" />
          Arquivar {/* i18n */}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
