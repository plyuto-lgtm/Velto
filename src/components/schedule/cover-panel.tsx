"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { absenceReasonLabel, labelOf, offerStatusLabel } from "@/components/cover/labels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/error-messages";
import { coverInfoAction, sendOffersAction, type CoverInfo } from "@/server/actions/cover";

const statusVariant: Record<string, "secondary" | "success" | "destructive" | "warning"> = {
  pending: "secondary",
  accepted: "success",
  declined: "destructive",
  too_late: "warning",
};

export function CoverPanel({ shiftId }: { shiftId: string }) {
  const router = useRouter();
  const [info, setInfo] = useState<CoverInfo | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [picked, setPicked] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  const load = useCallback(
    async (preselect: boolean) => {
      const res = await coverInfoAction(shiftId);
      if (!res.ok || !res.info) {
        setError(res.error ?? "unknown");
        return;
      }
      setError(undefined);
      setInfo(res.info);
      const pendingIds = new Set(res.info.offers.filter((o) => o.status === "pending").map((o) => o.workerId));
      setPicked(
        preselect
          ? res.info.suggestions
              .filter((s) => s.availableThatDay && s.underContract && !pendingIds.has(s.workerId))
              .slice(0, 3)
              .map((s) => s.workerId)
          : [],
      );
    },
    [shiftId],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await coverInfoAction(shiftId);
      if (cancelled) return;
      if (!res.ok || !res.info) {
        setError(res.error ?? "unknown");
        return;
      }
      setInfo(res.info);
      setPicked(
        res.info.suggestions
          .filter((s) => s.availableThatDay && s.underContract)
          .slice(0, 3)
          .map((s) => s.workerId),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [shiftId]);

  function send() {
    startTransition(async () => {
      const res = await sendOffersAction(shiftId, picked);
      if (!res.ok) {
        toast.error(errorMessage(res.error) ?? "Não foi possível enviar"); // i18n
        return;
      }
      const n = res.sent ?? 0;
      toast.success(`Oferta enviada a ${n} ${n === 1 ? "trabalhador" : "trabalhadores"}`); // i18n
      await load(false);
      router.refresh();
    });
  }

  if (error) {
    return (
      <p role="alert" className="text-destructive text-sm">
        {errorMessage(error)}
      </p>
    );
  }

  if (!info) {
    return (
      <div className="grid gap-2" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    );
  }

  const { absence, suggestions, offers } = info;

  return (
    <div className="grid gap-3 text-sm">
      {absence ? (
        <p>
          <span className="font-medium">Falta:</span> {absence.workerName} ·{" "}
          {labelOf(absenceReasonLabel, absence.reason)}
          {absence.note ? <span className="text-muted-foreground"> · {absence.note}</span> : null} {/* i18n */}
        </p>
      ) : null}

      {suggestions.length === 0 ? (
        <p className="text-muted-foreground">Ninguém livre neste horário {/* i18n */}</p>
      ) : (
        <fieldset className="grid gap-1">
          <legend className="sr-only">Trabalhadores sugeridos {/* i18n */}</legend>
          <ul className="divide-border divide-y rounded-md border">
            {suggestions.map((s) => {
              const id = `cover-${s.workerId}`;
              return (
                <li key={s.workerId}>
                  <label htmlFor={id} className="hover:bg-muted flex cursor-pointer items-center gap-2 px-2 py-1.5">
                    <input
                      id={id}
                      type="checkbox"
                      checked={picked.includes(s.workerId)}
                      onChange={(e) =>
                        setPicked((p) => (e.target.checked ? [...p, s.workerId] : p.filter((x) => x !== s.workerId)))
                      }
                      className="accent-primary focus-visible:ring-ring/50 size-4 rounded focus-visible:ring-[3px]"
                    />
                    <span className="min-w-0 flex-1 truncate font-medium">{s.name}</span>
                    <span className="text-muted-foreground text-xs tabular-nums">
                      {s.weekHours}/{s.contractHoursWeek} h
                    </span>
                    <span className="text-muted-foreground flex flex-wrap justify-end gap-x-2 text-xs">
                      {!s.availableThatDay ? <span>Indisponível neste dia</span> : null} {/* i18n */}
                      {!s.underContract ? <span>Acima das horas</span> : null} {/* i18n */}
                      {s.optIn ? <span>Aceita urgentes</span> : null} {/* i18n */}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          <Button
            type="button"
            size="sm"
            className="mt-1 justify-self-start"
            disabled={pending || picked.length === 0}
            onClick={send}
          >
            Enviar oferta ({picked.length}) {/* i18n */}
          </Button>
        </fieldset>
      )}

      {offers.length > 0 ? (
        <ul className="grid gap-1" aria-label="Ofertas enviadas" /* i18n */>
          {offers.map((o) => (
            <li key={o.workerId} className="flex items-center justify-between gap-2">
              <span className="truncate">{o.name}</span>
              <Badge variant={statusVariant[o.status] ?? "secondary"}>{labelOf(offerStatusLabel, o.status)}</Badge>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
