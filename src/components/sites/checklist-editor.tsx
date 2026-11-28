"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { Camera, ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { FormField, describedBy } from "@/components/form-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useErrorMessage } from "@/lib/error-messages";
import { addChecklistItemAction, moveChecklistItemAction, removeChecklistItemAction } from "@/server/actions/sites";
import { initialActionState } from "@/server/actions/result";
import type { ChecklistItem } from "@/server/types";

export function ChecklistEditor({ siteId, items }: { siteId: string; items: ChecklistItem[] }) {
  const t = useTranslations("sites.checklist");
  const errorMessage = useErrorMessage();
  const [pending, startTransition] = useTransition();
  const [state, formAction, adding] = useActionState(addChecklistItemAction.bind(null, siteId), initialActionState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  const move = (id: string, dir: -1 | 1) => startTransition(() => void moveChecklistItemAction(siteId, id, dir));
  const remove = (id: string) => startTransition(() => void removeChecklistItemAction(siteId, id));

  const zoneError = errorMessage(state.fieldErrors?.zone);
  const taskError = errorMessage(state.fieldErrors?.task);

  return (
    <Card className="gap-3 p-4">
      <CardTitle className="flex items-baseline gap-2">
        <h2>{t("title")}</h2>
        <span className="text-muted-foreground text-sm font-normal">{items.length}</span>
      </CardTitle>

      {items.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("empty")}</p>
      ) : (
        <ul className="divide-border divide-y" aria-busy={pending}>
          {items.map((item, i) => (
            <li key={item.id} className="flex items-center gap-3 py-1.5">
              <span className="text-muted-foreground w-32 shrink-0 truncate text-xs">
                {i > 0 && items[i - 1].zone === item.zone ? "" : item.zone}
              </span>
              <span className="min-w-0 flex-1 text-sm">{item.task}</span>
              {item.photoRequired ? (
                <Badge variant="secondary">
                  <Camera aria-hidden />
                  {t("photo")}
                </Badge>
              ) : null}
              <div className="flex shrink-0 items-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  aria-label={t("moveUp", { task: item.task })}
                  disabled={pending || i === 0}
                  onClick={() => move(item.id, -1)}
                >
                  <ChevronUp aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  aria-label={t("moveDown", { task: item.task })}
                  disabled={pending || i === items.length - 1}
                  onClick={() => move(item.id, 1)}
                >
                  <ChevronDown aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-destructive size-8"
                  aria-label={t("remove", { task: item.task })}
                  disabled={pending}
                  onClick={() => remove(item.id)}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form ref={formRef} action={formAction} className="border-border grid gap-3 border-t pt-3">
        <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
          <FormField id="checklist-zone" label={t("zone")} error={zoneError}>
            <Input
              id="checklist-zone"
              name="zone"
              required
              aria-invalid={!!zoneError}
              aria-describedby={describedBy("checklist-zone", { error: zoneError })}
            />
          </FormField>
          <FormField id="checklist-task" label={t("task")} error={taskError}>
            <Input
              id="checklist-task"
              name="task"
              required
              aria-invalid={!!taskError}
              aria-describedby={describedBy("checklist-task", { error: taskError })}
            />
          </FormField>
        </div>
        {state.error ? (
          <p role="alert" className="text-destructive text-sm">
            {errorMessage(state.error)}
          </p>
        ) : null}
        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="photoRequired" className="accent-primary size-4" />
            {t("photoRequired")}
          </label>
          <Button type="submit" size="sm" disabled={adding}>
            {t("add")}
          </Button>
        </div>
      </form>
    </Card>
  );
}
