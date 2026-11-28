"use client";

import { Camera, Check, CheckCircle2, Circle, Loader2, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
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
      <div
        role="progressbar"
        aria-label={t("progressBar")}
        aria-valuemin={0}
        aria-valuemax={items.length}
        aria-valuenow={count}
        className="bg-muted h-2 w-full overflow-hidden rounded-full"
      >
        <div
          className="bg-primary h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${items.length ? (count / items.length) * 100 : 0}%` }}
        />
      </div>
      {items.length > 0 && count === items.length ? (
        <p role="status" className="text-success flex items-center gap-2 text-base font-medium">
          <CheckCircle2 className="size-6" aria-hidden />
          {t("allDone")}
        </p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <ChecklistRow
            key={item.id}
            shiftId={shiftId}
            item={item}
            done={done.has(item.id)}
            onDone={() => {
              setDone((s) => new Set(s).add(item.id));
              router.refresh();
            }}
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

/**
 * Proof photo: a dashed slot shows the photo is still missing. After taking it, the worker sees it
 * and confirms (or retakes) before upload, so a blurry photo is not sent by accident.
 */
function PhotoTask({ shiftId, item, onDone }: { shiftId: string; item: ChecklistItem; onDone: () => void }) {
  const t = useTranslations("worker.checklist");
  const errorMessage = useErrorMessage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [preview, setPreview] = useState<{ blob: Blob; url: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => (preview ? URL.revokeObjectURL(preview.url) : undefined), [preview]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const blob = await downscaleToJpeg(file);
      setPreview({ blob, url: URL.createObjectURL(blob) });
    } catch (err) {
      setError(errorMessage(err instanceof Error ? err.message : "unknown"));
    } finally {
      setBusy(false);
    }
  }

  async function upload() {
    if (!preview || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const fd = new FormData();
      fd.set("shiftId", shiftId);
      fd.set("itemId", item.id);
      fd.set("photo", new File([preview.blob], "photo.jpg", { type: "image/jpeg" }));
      const res = await completeTaskAction(initialActionState, fd);
      if (res.ok) onDone();
      else setError(errorMessage(res.error));
    } catch (err) {
      setError(errorMessage(err instanceof Error ? err.message : "unknown"));
    } finally {
      setBusy(false);
    }
  }

  const slot =
    "flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-input text-muted-foreground";

  return (
    <div className="flex flex-col items-end gap-1">
      {preview ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="border-input text-foreground focus-visible:ring-ring/50 flex size-14 shrink-0 items-center justify-center rounded-full border outline-none focus-visible:ring-[3px] disabled:opacity-50"
            aria-label={t("retake", { task: item.task })}
          >
            <RotateCcw className="size-6" aria-hidden />
          </button>
          <button
            type="button"
            onClick={upload}
            disabled={busy}
            className={roundBtn}
            aria-label={t("usePhoto", { task: item.task })}
          >
            {busy ? <Loader2 className="size-7 animate-spin" aria-hidden /> : <Check className="size-7" aria-hidden />}
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
          <img src={preview.url} alt={t("preview", { task: item.task })} className="size-14 rounded-xl object-cover" />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className={cn(slot, "focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px] disabled:opacity-50")}
          aria-label={t("photo", { task: item.task })}
        >
          {busy ? <Loader2 className="size-7 animate-spin" aria-hidden /> : <Camera className="size-7" aria-hidden />}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        disabled={busy}
        onChange={onFile}
      />
      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
    </div>
  );
}
