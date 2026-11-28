"use client";

import { Camera, Check, Circle, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef, useState } from "react";

import { useErrorMessage } from "@/lib/error-messages";
import { downscaleToJpeg } from "@/lib/downscale-image";
import { cn } from "@/lib/utils";
import { completeTaskAction } from "@/server/actions/worker-app";
import { type ActionState, initialActionState } from "@/server/actions/result";
import type { ChecklistItem } from "@/server/types";

type Props = { shiftId: string; items: ChecklistItem[]; doneItemIds: string[] };

export function WorkerChecklist({ shiftId, items, doneItemIds }: Props) {
  const t = useTranslations("worker.checklist");
  const [done, setDone] = useState(() => new Set(doneItemIds));
  useEffect(() => setDone(new Set(doneItemIds)), [doneItemIds]);
  const count = items.filter((i) => done.has(i.id)).length;

  return (
    <section aria-labelledby="checklist-h" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 id="checklist-h" className="text-xl font-semibold">
          {t("title")}
        </h2>
        <span
          className="text-muted-foreground text-lg font-medium tabular-nums"
          aria-label={t("progress", { count, total: items.length })}
        >
          {count}/{items.length}
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <ChecklistRow
            key={item.id}
            shiftId={shiftId}
            item={item}
            done={done.has(item.id)}
            onDone={() => setDone((s) => new Set(s).add(item.id))}
          />
        ))}
      </ul>
    </section>
  );
}

function ChecklistRow({
  shiftId,
  item,
  done,
  onDone,
}: {
  shiftId: string;
  item: ChecklistItem;
  done: boolean;
  onDone: () => void;
}) {
  const t = useTranslations("worker.checklist");
  return (
    <li className="border-border bg-card text-card-foreground flex min-h-14 items-center justify-between gap-3 rounded-2xl border p-3">
      <div className="min-w-0">
        <p className="text-muted-foreground text-sm">{item.zone}</p>
        <p className={cn("text-base font-medium", done && "text-muted-foreground line-through")}>{item.task}</p>
      </div>
      {done ? (
        <span
          className="text-success flex size-14 shrink-0 items-center justify-center"
          role="img"
          aria-label={t("done")}
        >
          <Check className="size-8" aria-hidden />
        </span>
      ) : item.photoRequired ? (
        <PhotoTask shiftId={shiftId} item={item} onDone={onDone} />
      ) : (
        <PlainTask shiftId={shiftId} item={item} onDone={onDone} />
      )}
    </li>
  );
}

const roundBtn =
  "flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50";

function PlainTask({ shiftId, item, onDone }: { shiftId: string; item: ChecklistItem; onDone: () => void }) {
  const t = useTranslations("worker.checklist");
  const errorMessage = useErrorMessage();
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const res = await completeTaskAction(prev, fd);
    if (res.ok) onDone();
    return res;
  }, initialActionState);
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="shiftId" value={shiftId} />
      <input type="hidden" name="itemId" value={item.id} />
      <button type="submit" disabled={pending} className={roundBtn} aria-label={t("complete", { task: item.task })}>
        {pending ? <Loader2 className="size-7 animate-spin" aria-hidden /> : <Circle className="size-7" aria-hidden />}
      </button>
      {state.error ? (
        <p role="alert" className="text-destructive text-sm">
          {errorMessage(state.error)}
        </p>
      ) : null}
    </form>
  );
}

function PhotoTask({ shiftId, item, onDone }: { shiftId: string; item: ChecklistItem; onDone: () => void }) {
  const t = useTranslations("worker.checklist");
  const errorMessage = useErrorMessage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const inputRef = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const blob = await downscaleToJpeg(file);
      const fd = new FormData();
      fd.set("shiftId", shiftId);
      fd.set("itemId", item.id);
      fd.set("photo", new File([blob], "photo.jpg", { type: "image/jpeg" }));
      const res = await completeTaskAction(initialActionState, fd);
      if (res.ok) onDone();
      else setError(errorMessage(res.error));
    } catch (err) {
      setError(errorMessage(err instanceof Error ? err.message : "unknown"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <label
        className={cn(
          roundBtn,
          "focus-within:ring-ring/50 cursor-pointer focus-within:ring-[3px]",
          busy && "opacity-50",
        )}
        aria-label={t("photo", { task: item.task })}
      >
        {busy ? <Loader2 className="size-7 animate-spin" aria-hidden /> : <Camera className="size-7" aria-hidden />}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          disabled={busy}
          onChange={onFile}
        />
      </label>
      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
    </div>
  );
}
