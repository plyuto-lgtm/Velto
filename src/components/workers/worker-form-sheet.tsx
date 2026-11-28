"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { describedBy, FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useErrorMessage } from "@/lib/error-messages";
import { createWorkerAction, updateWorkerAction } from "@/server/actions/workers";
import { initialActionState, type ActionState } from "@/server/actions/result";
import type { Worker } from "@/server/types";

import { weekdayKey, WEEKDAYS } from "./weekdays";

type Props = {
  worker?: Worker;
  trigger: React.ReactNode;
  /** Open on mount (deep link `?new=1`). Closing drops the query string. */
  defaultOpen?: boolean;
};

export function WorkerFormSheet({ worker, trigger, defaultOpen = false }: Props) {
  const t = useTranslations("workers.form");
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(defaultOpen);
  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next && defaultOpen) router.replace(pathname);
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-md" closeLabel={t("close")}>
        <SheetHeader>
          <SheetTitle>{worker ? t("titleEdit") : t("titleNew")}</SheetTitle>
          <SheetDescription>{worker ? t("descriptionEdit") : t("descriptionNew")}</SheetDescription>
        </SheetHeader>
        <WorkerForm worker={worker} onDone={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

function WorkerForm({ worker, onDone }: { worker?: Worker; onDone: () => void }) {
  const t = useTranslations("workers.form");
  const tWeekdays = useTranslations("workers.weekdays");
  const tLang = useTranslations("workers.language");
  const tChannel = useTranslations("messages.channel");
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const action = worker ? updateWorkerAction.bind(null, worker.id) : createWorkerAction;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, initialActionState);
  const handled = useRef<ActionState | null>(null);

  useEffect(() => {
    if (!state.ok || handled.current === state) return;
    handled.current = state;
    toast.success(t("saved"));
    onDone();
    if (!worker && state.id) router.push(`/app/workers/${state.id}`);
  }, [state, worker, router, onDone, t]);

  const fe = state.fieldErrors ?? {};
  const err = (k: string) => errorMessage(fe[k]);
  const phoneHint = t("phoneHint");
  const optInHint = t("optInHint");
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
      <FormField id="worker-name" label={t("name")} error={nameError}>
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
      <FormField id="worker-phone" label={t("phone")} hint={phoneHint} error={phoneError}>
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
      <FormField id="worker-channel" label={t("channel")} error={err("channel")}>
        <NativeSelect id="worker-channel" name="channel" defaultValue={worker?.channel ?? "whatsapp"}>
          <option value="whatsapp">{tChannel("whatsapp")}</option>
          <option value="sms">{tChannel("sms")}</option>
        </NativeSelect>
      </FormField>
      <FormField id="worker-language" label={t("language")} error={err("language")}>
        <NativeSelect id="worker-language" name="language" defaultValue={worker?.language ?? "pt-PT"}>
          <option value="pt-PT">{tLang("ptPT")}</option>
          <option value="en">{tLang("en")}</option>
        </NativeSelect>
      </FormField>
      <FormField id="worker-hours" label={t("hoursWeek")} error={hoursError}>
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
            {t("optIn")}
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
        <legend className="mb-1.5 text-sm leading-none font-medium">{t("days")}</legend>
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
                title={tWeekdays(`long.${weekdayKey(d)}`)}
                className="border-input text-muted-foreground hover:bg-accent peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-ring/50 inline-flex h-9 min-w-11 cursor-pointer items-center justify-center rounded-md border px-2 text-sm font-medium select-none peer-focus-visible:ring-[3px]"
              >
                {tWeekdays(`short.${weekdayKey(d)}`)}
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
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? t("saving") : t("save")}
        </Button>
      </div>
    </form>
  );
}
