"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { describedBy, FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/error-messages";
import { createClientAction } from "@/server/actions/sites";
import { createSiteAction, updateSiteAction } from "@/server/actions/sites";
import { initialActionState, type ActionState } from "@/server/actions/result";
import type { Client, Site } from "@/server/types";

const NEW_CLIENT = "__new__";

type SiteFormSheetProps = {
  clients: Client[];
  site?: Site;
  trigger: React.ReactNode;
};

export function SiteFormSheet({ clients, site, trigger }: SiteFormSheetProps) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-md" closeLabel="Fechar" /* i18n */>
        <SheetHeader>
          <SheetTitle>{site ? "Editar local" : "Novo local"}</SheetTitle> {/* i18n */}
          <SheetDescription>
            {site ? "Atualize os dados deste local." : "Indique o cliente, a morada e as horas de contrato."}{" "}
            {/* i18n */}
          </SheetDescription>
        </SheetHeader>
        {/* Mounted only while open, so the form state resets on every open. */}
        <SiteForm clients={clients} site={site} onDone={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

function SiteForm({ clients, site, onDone }: { clients: Client[]; site?: Site; onDone: () => void }) {
  const router = useRouter();
  const action = site ? updateSiteAction.bind(null, site.id) : createSiteAction;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, initialActionState);
  const handled = useRef<ActionState | null>(null);

  const [extraClients, setExtraClients] = useState<Client[]>([]);
  const allClients = [...clients, ...extraClients];
  const [clientId, setClientId] = useState(site?.clientId ?? "");
  const [newName, setNewName] = useState("");
  const [newNif, setNewNif] = useState("");
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const [clientError, setClientError] = useState<string>();
  const [clientPending, startClient] = useTransition();

  useEffect(() => {
    if (!state.ok || handled.current === state) return;
    handled.current = state;
    toast.success("Local guardado"); // i18n
    onDone();
    if (!site && state.id) router.push(`/app/sites/${state.id}`);
  }, [state, site, onDone, router]);

  function createClient() {
    const fd = new FormData();
    fd.set("name", newName);
    fd.set("nif", newNif);
    setClientErrors({});
    setClientError(undefined);
    startClient(async () => {
      const res = await createClientAction(initialActionState, fd);
      if (res.ok && res.id) {
        const created: Client = {
          id: res.id,
          companyId: "",
          name: newName.trim(),
          nif: newNif.trim() || null,
          contact: null,
        };
        setExtraClients((prev) => [...prev, created]);
        setClientId(res.id);
        setNewName("");
        setNewNif("");
      } else {
        setClientErrors(res.fieldErrors ?? {});
        setClientError(res.error ? errorMessage(res.error) : undefined);
      }
    });
  }

  const fe = state.fieldErrors ?? {};
  const err = (key: string) => errorMessage(fe[key]);
  const clientFieldError = err("clientId");
  const notesHint = "Chave, código do alarme, contacto. Só visível para si."; // i18n
  const creatingClient = clientId === NEW_CLIENT;

  return (
    <form action={formAction} className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
      <FormField id="site-client" label="Cliente" error={clientFieldError}>
        <NativeSelect
          id="site-client"
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          aria-invalid={!!clientFieldError}
          aria-describedby={describedBy("site-client", { error: clientFieldError })}
          required
        >
          <option value="" disabled>
            Selecione um cliente {/* i18n */}
          </option>
          {allClients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
          <option value={NEW_CLIENT}>+ Novo cliente {/* i18n */}</option>
        </NativeSelect>
      </FormField>
      {/* The select value must not be submitted as "__new__"; the real id is sent below. */}
      <input type="hidden" name="clientId" value={creatingClient ? "" : clientId} />

      {creatingClient ? (
        <div className="border-border bg-muted/40 grid gap-3 rounded-md border p-3">
          <FormField id="new-client-name" label="Nome do cliente" error={errorMessage(clientErrors.name)}>
            <Input
              id="new-client-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              aria-invalid={!!clientErrors.name}
              aria-describedby={describedBy("new-client-name", { error: errorMessage(clientErrors.name) })}
            />
          </FormField>
          <FormField id="new-client-nif" label="NIF (opcional)" error={errorMessage(clientErrors.nif)}>
            <Input
              id="new-client-nif"
              inputMode="numeric"
              value={newNif}
              onChange={(e) => setNewNif(e.target.value)}
              aria-invalid={!!clientErrors.nif}
              aria-describedby={describedBy("new-client-nif", { error: errorMessage(clientErrors.nif) })}
            />
          </FormField>
          {clientError ? (
            <p role="alert" className="text-destructive text-sm">
              {clientError}
            </p>
          ) : null}
          <Button type="button" variant="outline" size="sm" onClick={createClient} disabled={clientPending}>
            {clientPending ? "A criar…" : "Criar cliente"} {/* i18n */}
          </Button>
        </div>
      ) : null}

      <FormField id="site-name" label="Nome" error={err("name")}>
        <Input
          id="site-name"
          name="name"
          defaultValue={site?.name}
          required
          aria-invalid={!!err("name")}
          aria-describedby={describedBy("site-name", { error: err("name") })}
        />
      </FormField>

      <FormField id="site-address" label="Morada" error={err("address")}>
        <Input
          id="site-address"
          name="address"
          defaultValue={site?.address}
          required
          aria-invalid={!!err("address")}
          aria-describedby={describedBy("site-address", { error: err("address") })}
        />
      </FormField>

      <FormField id="site-hours" label="Horas de contrato por mês" error={err("contractHoursMonth")}>
        <Input
          id="site-hours"
          name="contractHoursMonth"
          type="number"
          step={0.5}
          min={0}
          inputMode="decimal"
          defaultValue={site?.contractHoursMonth ?? ""}
          required
          aria-invalid={!!err("contractHoursMonth")}
          aria-describedby={describedBy("site-hours", { error: err("contractHoursMonth") })}
        />
      </FormField>

      <FormField id="site-notes" label="Notas de acesso" hint={notesHint} error={err("accessNotes")}>
        <Textarea
          id="site-notes"
          name="accessNotes"
          rows={4}
          defaultValue={site?.accessNotes ?? ""}
          aria-invalid={!!err("accessNotes")}
          aria-describedby={describedBy("site-notes", { hint: notesHint, error: err("accessNotes") })}
        />
      </FormField>

      {state.error ? (
        <p role="alert" className="text-destructive text-sm">
          {errorMessage(state.error)}
        </p>
      ) : null}

      <div className="mt-auto flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancelar {/* i18n */}
        </Button>
        <Button type="submit" disabled={pending || creatingClient}>
          {pending ? "A guardar…" : "Guardar"} {/* i18n */}
        </Button>
      </div>
    </form>
  );
}
