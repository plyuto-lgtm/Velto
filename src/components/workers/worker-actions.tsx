"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Archive, Copy, Link2, MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/error-messages";
import { archiveWorkerAction, createInviteLinkAction } from "@/server/actions/workers";

export function InviteLinkPanel({ workerId }: { workerId: string }) {
  const [pending, start] = useTransition();
  const [url, setUrl] = useState<string | null>(null);
  const router = useRouter();

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado"); // i18n
    } catch {
      toast.error("Não foi possível copiar"); // i18n
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Button
        variant="outline"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await createInviteLinkAction(workerId);
            if (res.ok && res.url) {
              setUrl(res.url);
              toast.success("Convite enviado"); // i18n
              router.refresh();
            } else toast.error(errorMessage(res.ok ? undefined : res.error) ?? "");
          })
        }
      >
        <Link2 aria-hidden="true" />
        Criar link de acesso {/* i18n */}
      </Button>
      {url ? (
        <div className="bg-card border-border absolute top-full right-6 z-20 mt-2 grid w-96 max-w-[calc(100vw-3rem)] gap-2 rounded-lg border p-3 shadow-md">
          <div className="flex gap-2">
            <Input
              readOnly
              value={url}
              aria-label="Link de acesso" /* i18n */
              onFocus={(e) => e.currentTarget.select()}
            />
            <Button variant="outline" onClick={copy}>
              <Copy aria-hidden="true" />
              Copiar {/* i18n */}
            </Button>
          </div>
          <p className="text-muted-foreground text-xs">
            O link também foi enviado ao trabalhador por mensagem. Válido 7 dias. Um link novo anula o anterior.{" "}
            {/* i18n */}
          </p>
        </div>
      ) : null}
    </div>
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
