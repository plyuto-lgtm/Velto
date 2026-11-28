"use client";

import { useActionState, useState } from "react";
import { Bus, CircleHelp, Thermometer, Users } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useErrorMessage } from "@/lib/error-messages";
import { initialActionState } from "@/server/actions/result";
import { reportAbsenceAction } from "@/server/actions/worker-app";
import { cn } from "@/lib/utils";

const REASONS = [
  { value: "sick", Icon: Thermometer },
  { value: "family", Icon: Users },
  { value: "transport", Icon: Bus },
  { value: "other", Icon: CircleHelp },
] as const;

export function AbsenceForm({ shiftId }: { shiftId: string }) {
  const t = useTranslations("worker.absence");
  const errorMessage = useErrorMessage();
  const [state, action, pending] = useActionState(reportAbsenceAction, initialActionState);
  const [reason, setReason] = useState<string>("");

  const error = state.error ?? Object.values(state.fieldErrors ?? {})[0];

  return (
    <form action={action} className="flex flex-1 flex-col gap-4">
      <input type="hidden" name="shiftId" value={shiftId} />
      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="sr-only">{t("reason")}</legend>
        {REASONS.map(({ value, Icon }) => (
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
            {t(`reasons.${value}`)}
          </label>
        ))}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="note" className="text-sm font-medium">
          {t("note")}
        </label>
        <Textarea id="note" name="note" rows={3} maxLength={300} />
      </div>

      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {errorMessage(error)}
        </p>
      ) : null}

      <Button type="submit" size="touch" className="mt-auto w-full" disabled={pending || !reason}>
        {t("submit")}
      </Button>
    </form>
  );
}
