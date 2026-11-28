"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { describedBy, FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/error-messages";
import { addEventAction, correctEventAction } from "@/server/actions/time-records";
import { initialActionState, type ActionState } from "@/server/actions/result";

export type HistoryEntry = {
  /** Local time HH:MM that this entry counts as. */
  time: string;
  /** "QR" or "Dono" for the original; null for corrections. */
  method: string | null;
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
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-md" closeLabel="Fechar" /* i18n */>
        <SheetHeader>
          <SheetTitle>Corrigir registo</SheetTitle> {/* i18n */}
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
  const missingOut = p.outId === null;
  const [mode, setMode] = useState<Mode>(missingOut ? "add" : "in");

  return (
    <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">O que quer fazer?</legend> {/* i18n */}
        {missingOut ? (
          <ModeOption value="add" mode={mode} onChange={setMode} label="Adicionar saída" /> /* i18n */
        ) : null}
        <ModeOption value="in" mode={mode} onChange={setMode} label="Corrigir entrada" /> {/* i18n */}
        <ModeOption value="out" mode={mode} onChange={setMode} label="Corrigir saída" disabled={missingOut} />{" "}
        {/* i18n */}
      </fieldset>
      <ModeForm key={mode} mode={mode} p={p} onDone={onDone} />
      <History title="Entrada" entries={p.history.in} /> {/* i18n */}
      {p.outId ? <History title="Saída" entries={p.history.out} /> : null} {/* i18n */}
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
  const adding = mode === "add";
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    adding ? addEventAction : correctEventAction,
    initialActionState,
  );
  const handled = useRef<ActionState | null>(null);

  useEffect(() => {
    if (!state.ok || handled.current === state) return;
    handled.current = state;
    toast.success("Registo corrigido"); // i18n
    onDone();
  }, [state, onDone]);

  const current = mode === "out" ? p.outLocal : p.inLocal;
  const defaults = adding ? { date: p.inLocal.date, time: "" } : (current ?? p.inLocal);
  const fe = state.fieldErrors ?? {};
  const err = (key: string) => (fe[key] ? errorMessage(fe[key]) : undefined);
  const reasonHint = "Fica registado. O registo original não é apagado."; // i18n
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
        <FormField id="rec-date" label="Data" error={err("date")}>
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
        <FormField id="rec-time" label="Hora" error={err("time")}>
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

      <FormField id="rec-reason" label="Motivo" hint={reasonHint} error={err("reason")}>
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
          Cancelar {/* i18n */}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "A guardar…" : adding ? "Adicionar saída" : "Guardar correção"} {/* i18n */}
        </Button>
      </div>
    </form>
  );
}

function History({ title, entries }: { title: string; entries: HistoryEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <section aria-label={`Histórico: ${title}`} className="border-border border-t pt-3">
      <h3 className="mb-1 text-sm font-medium">{title}</h3>
      <ul className="text-muted-foreground grid gap-1 text-sm">
        {entries.map((e, i) => (
          <li key={i}>
            {e.original
              ? `Original ${e.time}${e.method ? ` (${e.method})` : ""}`
              : `Corrigido para ${e.time} · ${e.reason ?? ""} · ${e.recordedOn}`}
          </li>
        ))}
      </ul>
    </section>
  );
}
