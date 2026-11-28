"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { describedBy, FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { errorMessage } from "@/lib/error-messages";
import { createWorkerAction, updateWorkerAction } from "@/server/actions/workers";
import { initialActionState, type ActionState } from "@/server/actions/result";
import type { Worker } from "@/server/types";

import { WEEKDAY_NAMES, WEEKDAY_SHORT, WEEKDAYS } from "./weekdays";

type Props = { worker?: Worker; trigger: React.ReactNode };

export function WorkerFormSheet({ worker, trigger }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-md" closeLabel="Fechar" /* i18n */>
        <SheetHeader>
          <SheetTitle>{worker ? "Editar trabalhador" : "Novo trabalhador"}</SheetTitle> {/* i18n */}
          <SheetDescription>
            {worker
              ? "Atualize os dados do trabalhador."
              : "Depois de guardar, envie o convite na página do trabalhador."}{" "}
            {/* i18n */}
          </SheetDescription>
        </SheetHeader>
        <WorkerForm worker={worker} onDone={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

function WorkerForm({ worker, onDone }: { worker?: Worker; onDone: () => void }) {
  const router = useRouter();
  const action = worker ? updateWorkerAction.bind(null, worker.id) : createWorkerAction;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, initialActionState);
  const handled = useRef<ActionState | null>(null);

  useEffect(() => {
    if (!state.ok || handled.current === state) return;
    handled.current = state;
    toast.success("Trabalhador guardado"); // i18n
    onDone();
    if (!worker && state.id) router.push(`/app/workers/${state.id}`);
  }, [state, worker, router, onDone]);

  const fe = state.fieldErrors ?? {};
  const err = (k: string) => errorMessage(fe[k]);
  const phoneHint = "Recebe mensagens por WhatsApp ou SMS"; // i18n
  const optInHint = "Pode receber estas ofertas fora do horário de silêncio"; // i18n
  const nameError = err("name");
  const phoneError = err("phone");
  const hoursError = err("contractHoursWeek");
  const availError = err("availability");

  return (
    <form action={formAction} className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4" noValidate>
      {state.error ? (
        <p role="alert" className="text-destructive text-sm">
          {errorMessage(state.error)}
        </p>
      ) : null}
      <FormField id="worker-name" label="Nome" /* i18n */ error={nameError}>
        <Input
          id="worker-name"
          name="name"
          defaultValue={worker?.name}
          required
          autoComplete="off"
          aria-invalid={!!nameError}
          aria-describedby={describedBy("worker-name", { error: nameError })}
        />
      </FormField>
      <FormField id="worker-phone" label="Telefone" /* i18n */ hint={phoneHint} error={phoneError}>
        <Input
          id="worker-phone"
          name="phone"
          type="tel"
          defaultValue={worker?.phone}
          required
          autoComplete="off"
          aria-invalid={!!phoneError}
          aria-describedby={describedBy("worker-phone", { hint: phoneHint, error: phoneError })}
        />
      </FormField>
      <FormField id="worker-channel" label="Canal" /* i18n */ error={err("channel")}>
        <NativeSelect id="worker-channel" name="channel" defaultValue={worker?.channel ?? "whatsapp"}>
          <option value="whatsapp">WhatsApp</option>
          <option value="sms">SMS</option>
        </NativeSelect>
      </FormField>
      <FormField id="worker-language" label="Língua" /* i18n */ error={err("language")}>
        <NativeSelect id="worker-language" name="language" defaultValue={worker?.language ?? "pt-PT"}>
          <option value="pt-PT">Português</option>
          <option value="en">English</option>
        </NativeSelect>
      </FormField>
      <FormField id="worker-hours" label="Horas de contrato por semana" /* i18n */ error={hoursError}>
        <Input
          id="worker-hours"
          name="contractHoursWeek"
          type="number"
          inputMode="decimal"
          min={0}
          max={60}
          step="0.5"
          defaultValue={worker?.contractHoursWeek ?? 20}
          className="tabular-nums"
          aria-invalid={!!hoursError}
          aria-describedby={describedBy("worker-hours", { error: hoursError })}
        />
      </FormField>
      <div className="flex items-start gap-3">
        <input
          id="worker-opt-in"
          type="checkbox"
          name="replacementOptIn"
          defaultChecked={worker?.replacementOptIn}
          aria-describedby="worker-opt-in-hint"
          className="border-input accent-primary focus-visible:ring-ring/50 mt-0.5 size-4 shrink-0 rounded-sm focus-visible:ring-[3px]"
        />
        <div className="grid gap-1">
          <label htmlFor="worker-opt-in" className="text-sm leading-none font-medium">
            Aceita ofertas urgentes de substituição {/* i18n */}
          </label>
          <p id="worker-opt-in-hint" className="text-muted-foreground text-sm">
            {optInHint}
          </p>
        </div>
      </div>
      <fieldset
        className="grid gap-1.5"
        aria-invalid={!!availError}
        aria-describedby={describedBy("worker-days", { error: availError })}
      >
        <legend className="mb-1.5 text-sm leading-none font-medium">Dias disponíveis {/* i18n */}</legend>
        <div className="flex flex-wrap gap-1.5">
          {WEEKDAYS.map((d) => (
            <div key={d}>
              <input
                id={`worker-day-${d}`}
                type="checkbox"
                name="availability"
                value={d}
                defaultChecked={worker?.availability.includes(d) ?? d <= 5}
                className="peer sr-only"
              />
              <label
                htmlFor={`worker-day-${d}`}
                title={WEEKDAY_NAMES[d]}
                className="border-input text-muted-foreground hover:bg-accent peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-ring/50 inline-flex h-9 min-w-11 cursor-pointer items-center justify-center rounded-md border px-2 text-sm font-medium select-none peer-focus-visible:ring-[3px]"
              >
                {WEEKDAY_SHORT[d]}
              </label>
            </div>
          ))}
        </div>
        {availError ? (
          <p id="worker-days-error" role="alert" className="text-destructive text-sm">
            {availError}
          </p>
        ) : null}
      </fieldset>
      <div className="mt-auto flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancelar {/* i18n */}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "A guardar…" : "Guardar"} {/* i18n */}
        </Button>
      </div>
    </form>
  );
}
