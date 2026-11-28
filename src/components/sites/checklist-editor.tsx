"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { Camera, ChevronDown, ChevronUp, Trash2 } from "lucide-react";

import { FormField, describedBy } from "@/components/form-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/error-messages";
import { addChecklistItemAction, moveChecklistItemAction, removeChecklistItemAction } from "@/server/actions/sites";
import { initialActionState } from "@/server/actions/result";
import type { ChecklistItem } from "@/server/types";

export function ChecklistEditor({ siteId, items }: { siteId: string; items: ChecklistItem[] }) {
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
        <h2>Tarefas{/* i18n */}</h2>
        <span className="text-muted-foreground text-sm font-normal">{items.length}</span>
      </CardTitle>

      {items.length === 0 ? (
        <p className="text-muted-foreground text-sm">Ainda não há tarefas. Adicione a primeira.{/* i18n */}</p>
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
                  Foto{/* i18n */}
                </Badge>
              ) : null}
              <div className="flex shrink-0 items-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  aria-label={`Mover para cima: ${item.task}`} // i18n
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
                  aria-label={`Mover para baixo: ${item.task}`} // i18n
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
                  aria-label={`Remover: ${item.task}`} // i18n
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
          <FormField id="checklist-zone" label="Zona" /* i18n */ error={zoneError}>
            <Input
              id="checklist-zone"
              name="zone"
              required
              aria-invalid={!!zoneError}
              aria-describedby={describedBy("checklist-zone", { error: zoneError })}
            />
          </FormField>
          <FormField id="checklist-task" label="Tarefa" /* i18n */ error={taskError}>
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
            Foto obrigatória{/* i18n */}
          </label>
          <Button type="submit" size="sm" disabled={adding}>
            Adicionar{/* i18n */}
          </Button>
        </div>
      </form>
    </Card>
  );
}
