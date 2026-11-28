"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { describedBy, FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useErrorMessage } from "@/lib/error-messages";
import { addEventAction, correctEventAction } from "@/server/actions/time-records";
import { initialActionState, type ActionState } from "@/server/actions/result";

export type HistoryEntry = {
  /** Local time HH:MM that this entry counts as. */
  time: string;
  /** How the original was recorded; null for corrections. */
  method: "qr" | "owner" | null;
  reason: string | null;
  /** Local date (formatted) the entry was recorded. */
  recordedOn: string;
  original: boolean;
};

export type CorrectRecordSheetProps = {
  workerName: string;
  siteName: string;
  workerId: string;
  siteId: string;
  shiftId: string | null;
  inId: string;
  outId: string | null;
  /** Local date/time (Europe/Lisbon) of the current entrada / saída. */
  inLocal: { date: string; time: string };
  outLocal: { date: string; time: string } | null;
  history: { in: HistoryEntry[]; out: HistoryEntry[] };
  trigger?: React.ReactNode;
};

type Mode = "in" | "out" | "add";

export function CorrectRecordSheet({ trigger, ...props }: CorrectRecordSheetProps) {
  const [open, setOpen] = useState(false);
  const t = useTranslations("time.correct");
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{t("title")}</SheetTitle>
          <SheetDescription>
            {props.workerName} · {props.siteName}
          </SheetDescription>
        </SheetHeader>
        {/* Mounted only while open, so the form state resets on every open. */}
        <CorrectForm {...props} onDone={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

function CorrectForm({ onDone, ...p }: Omit<CorrectRecordSheetProps, "trigger"> & { onDone: () => void }) {
  const t = useTranslations("time.correct");
  const missingOut = p.outId === null;
  const [mode, setMode] = useState<Mode>(missingOut ? "add" : "in");

  return (
    <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">{t("whatToDo")}</legend>
        {missingOut ? <ModeOption value="add" mode={mode} onChange={setMode} label={t("addOut")} /> : null}
        <ModeOption value="in" mode={mode} onChange={setMode} label={t("fixIn")} />
        <ModeOption value="out" mode={mode} onChange={setMode} label={t("fixOut")} disabled={missingOut} />
      </fieldset>
      <ModeForm key={mode} mode={mode} p={p} onDone={onDone} />
      <History title={t("in")} entries={p.history.in} />
      {p.outId ? <History title={t("out")} entries={p.history.out} /> : null}
    </div>
  );
}

function ModeOption({
  value,
  mode,
  onChange,
  label,
  disabled,
}: {
  value: Mode;
  mode: Mode;
  onChange: (m: Mode) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center gap-2 text-sm has-[:disabled]:opacity-50">
      <input
        type="radio"
        name="mode"
        value={value}
        checked={mode === value}
        disabled={disabled}
        onChange={() => onChange(value)}
        className="accent-primary focus-visible:ring-ring/50 size-4 outline-none focus-visible:ring-[3px]"
      />
      {label}
    </label>
  );
}

function ModeForm({
  mode,
  p,
  onDone,
}: {
  mode: Mode;
  p: Omit<CorrectRecordSheetProps, "trigger">;
  onDone: () => void;
}) {
  const t = useTranslations("time.correct");
  const errorMessage = useErrorMessage();
  const adding = mode === "add";
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    adding ? addEventAction : correctEventAction,
    initialActionState,
  );
  const handled = useRef<ActionState | null>(null);

  useEffect(() => {
    if (!state.ok || handled.current === state) return;
    handled.current = state;
    toast.success(t("saved"));
    onDone();
  }, [state, onDone, t]);

  const current = mode === "out" ? p.outLocal : p.inLocal;
  const defaults = adding ? { date: p.inLocal.date, time: "" } : (current ?? p.inLocal);
  const fe = state.fieldErrors ?? {};
  const err = (key: string) => (fe[key] ? errorMessage(fe[key]) : undefined);
  const reasonHint = t("reasonHint");
  const eventId = mode === "out" ? p.outId : p.inId;

  return (
    <form action={formAction} className="grid gap-4">
      {adding ? (
        <>
          <input type="hidden" name="workerId" value={p.workerId} />
          <input type="hidden" name="siteId" value={p.siteId} />
          {p.shiftId ? <input type="hidden" name="shiftId" value={p.shiftId} /> : null}
          <input type="hidden" name="type" value="out" />
        </>
      ) : (
        <input type="hidden" name="eventId" value={eventId ?? ""} />
      )}

      <div className="grid grid-cols-2 gap-3">
        <FormField id="rec-date" label={t("date")} error={err("date")}>
          <Input
            id="rec-date"
            name="date"
            type="date"
            defaultValue={defaults.date}
            required
            aria-invalid={!!err("date")}
            aria-describedby={describedBy("rec-date", { error: err("date") })}
          />
        </FormField>
        <FormField id="rec-time" label={t("time")} error={err("time")}>
          <Input
            id="rec-time"
            name="time"
            type="time"
            defaultValue={defaults.time}
            required
            aria-invalid={!!err("time")}
            aria-describedby={describedBy("rec-time", { error: err("time") })}
          />
        </FormField>
      </div>

      <FormField id="rec-reason" label={t("reason")} hint={reasonHint} error={err("reason")}>
        <Textarea
          id="rec-reason"
          name="reason"
          rows={3}
          required
          minLength={3}
          aria-invalid={!!err("reason")}
          aria-describedby={describedBy("rec-reason", { hint: reasonHint, error: err("reason") })}
        />
      </FormField>

      {state.error ? (
        <p role="alert" className="text-destructive text-sm">
          {errorMessage(state.error)}
        </p>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? t("saving") : adding ? t("addOut") : t("save")}
        </Button>
      </div>
    </form>
  );
}

function History({ title, entries }: { title: string; entries: HistoryEntry[] }) {
  const t = useTranslations("time.correct");
  const tm = useTranslations("time.method");
  if (entries.length === 0) return null;
  return (
    <section aria-label={t("history", { title })} className="border-border border-t pt-3">
      <h3 className="mb-1 text-sm font-medium">{title}</h3>
      <ul className="text-muted-foreground grid gap-1 text-sm">
        {entries.map((e, i) => (
          <li key={i}>
            {e.original
              ? e.method
                ? t("originalMethod", { time: e.time, method: tm(e.method) })
                : t("original", { time: e.time })
              : t("corrected", { time: e.time, reason: e.reason ?? "", date: e.recordedOn })}
          </li>
        ))}
      </ul>
    </section>
  );
}
