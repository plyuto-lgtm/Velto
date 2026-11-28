"use client";

import { useActionState, useState } from "react";
import { Bus, CircleHelp, Thermometer, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/error-messages";
import { initialActionState } from "@/server/actions/result";
import { reportAbsenceAction } from "@/server/actions/worker-app";
import { cn } from "@/lib/utils";

const REASONS = [
  { value: "sick", label: "Doente", Icon: Thermometer }, // i18n
  { value: "family", label: "Família", Icon: Users }, // i18n
  { value: "transport", label: "Transporte", Icon: Bus }, // i18n
  { value: "other", label: "Outro", Icon: CircleHelp }, // i18n
] as const;

export function AbsenceForm({ shiftId }: { shiftId: string }) {
  const [state, action, pending] = useActionState(reportAbsenceAction, initialActionState);
  const [reason, setReason] = useState<string>("");

  const error = state.error ?? Object.values(state.fieldErrors ?? {})[0];

  return (
    <form action={action} className="flex flex-1 flex-col gap-4">
      <input type="hidden" name="shiftId" value={shiftId} />
      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="sr-only">Motivo {/* i18n */}</legend>
        {REASONS.map(({ value, label, Icon }) => (
          <label
            key={value}
            className={cn(
              "border-border focus-within:ring-ring/50 flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border p-3 text-base font-medium focus-within:ring-[3px]",
              reason === value ? "border-primary bg-primary text-primary-foreground" : "bg-card text-card-foreground",
            )}
          >
            <input
              type="radio"
              name="reason"
              value={value}
              checked={reason === value}
              onChange={() => setReason(value)}
              className="sr-only"
              required
            />
            <Icon className="size-8" aria-hidden="true" />
            {label}
          </label>
        ))}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="note" className="text-sm font-medium">
          Nota (opcional) {/* i18n */}
        </label>
        <Textarea id="note" name="note" rows={3} maxLength={300} />
      </div>

      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {errorMessage(error)}
        </p>
      ) : null}

      <Button type="submit" size="touch" className="mt-auto w-full" disabled={pending || !reason}>
        Avisar {/* i18n */}
      </Button>
    </form>
  );
}
