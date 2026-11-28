"use client";

import { useActionState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { describedBy, FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useErrorMessage } from "@/lib/error-messages";
import { initialActionState, type ActionState } from "@/server/actions/result";
import { updateSettingsAction } from "@/server/actions/settings";
import type { CompanySettings } from "@/server/types";

export function SettingsForm({ settings }: { settings: CompanySettings }) {
  const t = useTranslations("settings.form");
  const errorMessage = useErrorMessage();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(updateSettingsAction, initialActionState);
  const handled = useRef<ActionState | null>(null);

  useEffect(() => {
    if (!state.ok || handled.current === state) return;
    handled.current = state;
    toast.success(t("saved"));
  }, [state, t]);

  const err = (key: string) => errorMessage(state.fieldErrors?.[key]);
  const quietNote = t("quietNote");
  const reminderHint = t("reminderHint");

  return (
    <form action={formAction} className="grid max-w-xl gap-4">
      <FormField id="settings-name" label={t("name")} error={err("name")}>
        <Input
          id="settings-name"
          name="name"
          defaultValue={settings.name}
          required
          aria-invalid={!!err("name")}
          aria-describedby={describedBy("settings-name", { error: err("name") })}
        />
      </FormField>

      <div className="grid gap-1.5">
        <div className="grid grid-cols-2 gap-3">
          <FormField id="settings-quiet-start" label={t("quietStart")} error={err("quietStart")}>
            <Input
              id="settings-quiet-start"
              name="quietStart"
              type="time"
              defaultValue={settings.quietStart}
              required
              aria-invalid={!!err("quietStart")}
              aria-describedby={describedBy("settings-quiet-start", { error: err("quietStart") })}
            />
          </FormField>
          <FormField id="settings-quiet-end" label={t("quietEnd")} error={err("quietEnd")}>
            <Input
              id="settings-quiet-end"
              name="quietEnd"
              type="time"
              defaultValue={settings.quietEnd}
              required
              aria-invalid={!!err("quietEnd")}
              aria-describedby={describedBy("settings-quiet-end", { error: err("quietEnd") })}
            />
          </FormField>
        </div>
        <p className="text-muted-foreground text-sm">{quietNote}</p>
      </div>

      <FormField id="settings-reminder" label={t("reminderTime")} hint={reminderHint} error={err("reminderTime")}>
        <Input
          id="settings-reminder"
          name="reminderTime"
          type="time"
          defaultValue={settings.reminderTime}
          required
          aria-invalid={!!err("reminderTime")}
          aria-describedby={describedBy("settings-reminder", { hint: reminderHint, error: err("reminderTime") })}
        />
      </FormField>

      <div className="flex items-center gap-2">
        <input
          id="settings-sms"
          name="smsFallback"
          type="checkbox"
          defaultChecked={settings.smsFallback}
          className="accent-primary size-4"
        />
        <label htmlFor="settings-sms" className="text-sm">
          {t("smsFallback")}
        </label>
      </div>

      <FormField id="settings-late" label={t("lateThreshold")} error={err("lateThresholdMin")}>
        <Input
          id="settings-late"
          name="lateThresholdMin"
          type="number"
          min={0}
          inputMode="numeric"
          defaultValue={settings.lateThresholdMin}
          required
          aria-invalid={!!err("lateThresholdMin")}
          aria-describedby={describedBy("settings-late", { error: err("lateThresholdMin") })}
        />
      </FormField>

      {state.error ? (
        <p role="alert" className="text-destructive text-sm">
          {errorMessage(state.error)}
        </p>
      ) : null}

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? t("saving") : t("save")}
        </Button>
      </div>
    </form>
  );
}
