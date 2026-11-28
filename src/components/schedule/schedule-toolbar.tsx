"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Circle, Copy, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { copyPreviousWeekAction, publishWeekAction } from "@/server/actions/schedule";
import type { ScheduleView } from "@/server/schedule-view";

import { warningText } from "./warning-text";

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("pt-PT", {
    timeZone: "Europe/Lisbon",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function ScheduleToolbar({ view }: { view: ScheduleView }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);

  const unpublished = view.shifts.filter(
    (s) => s.publishedAt === null || (view.publishedAt !== null && s.updatedAt > s.publishedAt),
  );
  const recipients = new Set<string>();
  for (const s of [...unpublished, ...view.cancelledUnpublished]) if (s.workerId) recipients.add(s.workerId);

  const ctx = { workers: view.workers, sites: view.sites, shifts: view.shifts };
  const warningLines = [...view.warnings]
    .sort((a, b) => Number(b.kind === "uncovered") - Number(a.kind === "uncovered"))
    .map((w) => warningText(w, ctx));
  const nWarnings = view.warnings.length;

  function copyWeek() {
    startTransition(async () => {
      const res = await copyPreviousWeekAction(view.weekStart);
      if (res.ok) {
        toast.success(`${res.copied ?? 0} turnos copiados`); // i18n
        router.refresh();
      } else {
        toast.error("Não foi possível copiar a semana"); // i18n
      }
    });
  }

  function publish() {
    startTransition(async () => {
      const res = await publishWeekAction(view.weekStart);
      setConfirming(false);
      if (res.ok) {
        const n = res.messaged ?? 0;
        toast.success(
          n === 0
            ? "Semana publicada"
            : `Semana publicada · ${n} ${n === 1 ? "trabalhador avisado" : "trabalhadores avisados"}`,
        ); // i18n
        router.refresh();
      } else {
        toast.error("Não foi possível publicar a semana"); // i18n
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3 pb-4">
      <div className="flex items-center gap-3 text-sm">
        {view.unpublishedCount > 0 ? (
          <span className="text-warning-foreground flex items-center gap-1.5 font-medium">
            <Circle aria-hidden className="fill-warning text-warning size-2" />
            {view.unpublishedCount} alterações por publicar {/* i18n */}
          </span>
        ) : view.publishedAt ? (
          <span className="text-muted-foreground flex items-center gap-1.5">
            <Check aria-hidden className="size-4" />
            Publicado {formatTime(view.publishedAt)} {/* i18n */}
          </span>
        ) : (
          <span className="text-muted-foreground">Rascunho {/* i18n */}</span>
        )}

        {nWarnings > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <AlertTriangle aria-hidden />
                {nWarnings} avisos {/* i18n */}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-w-sm">
              {warningLines.map((line, i) => (
                <DropdownMenuItem key={i} className="whitespace-normal">
                  {line}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={copyWeek} disabled={pending}>
          <Copy aria-hidden />
          Copiar semana anterior {/* i18n */}
        </Button>
        {confirming ? (
          <>
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)} disabled={pending}>
              Cancelar {/* i18n */}
            </Button>
            <Button size="sm" onClick={publish} disabled={pending}>
              <Send aria-hidden />
              Confirmar: enviar a {recipients.size} trabalhadores
              {nWarnings > 0 ? ` (com ${nWarnings} avisos)` : ""}? {/* i18n */}
            </Button>
          </>
        ) : (
          <Button size="sm" onClick={() => setConfirming(true)} disabled={view.unpublishedCount === 0 || pending}>
            <Send aria-hidden />
            Publicar semana {/* i18n */}
          </Button>
        )}
      </div>
    </div>
  );
}
