import Link from "next/link";
import { Check } from "lucide-react";

import { PageHeader } from "@/components/app-shell/page-header";
import { ImportStep } from "@/components/setup/import-step";
import { SendInvitesButton } from "@/components/setup/send-invites-button";
import { activeStep, importKindFor, STEP_KEYS, stepsDone, type StepKey } from "@/components/setup/steps";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { setupProgress } from "@/server/import/import";
import { getSettings } from "@/server/repo/settings";
import { requireOwner } from "@/server/session";

// i18n
const LABELS: Record<StepKey, string> = {
  empresa: "Empresa",
  locais: "Locais",
  trabalhadores: "Trabalhadores",
  horario: "Horário",
  convites: "Convites",
};

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const { step: raw } = await searchParams;
  const { companyId } = await requireOwner();
  const [settings, progress] = await Promise.all([getSettings(companyId), setupProgress(companyId)]);
  const done = stepsDone(settings.name ?? "", progress);
  const active = activeStep(raw, done);
  const importKind = importKindFor(active);

  return (
    <>
      <PageHeader title="Configurar empresa" description="Cinco passos para ter tudo pronto." />
      <div className="flex flex-col gap-6 p-6 md:flex-row">
        <nav aria-label="Passos" className="md:w-56 md:shrink-0">
          <ol className="flex gap-2 overflow-x-auto md:flex-col md:gap-1">
            {STEP_KEYS.map((key, i) => (
              <li key={key}>
                <Link
                  href={`/app/setup?step=${key}`}
                  aria-current={key === active ? "step" : undefined}
                  className={cn(
                    "focus-visible:ring-ring/50 flex items-center gap-3 rounded-md px-3 py-2 text-sm whitespace-nowrap outline-none focus-visible:ring-[3px]",
                    key === active ? "bg-accent text-accent-foreground font-medium" : "hover:bg-accent/50",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs",
                      done[key] ? "bg-primary text-primary-foreground border-primary" : "border-border",
                    )}
                  >
                    {done[key] ? <Check className="size-3.5" aria-hidden="true" /> : i + 1}
                  </span>
                  <span>{LABELS[key]}</span>
                  {done[key] ? <span className="sr-only">(feito)</span> : null}
                </Link>
              </li>
            ))}
          </ol>
        </nav>

        <Card className="min-w-0 flex-1 gap-4 p-6">
          <h2 className="text-base font-semibold">{LABELS[active]}</h2>
          {active === "empresa" ? (
            <div className="space-y-3">
              <p className="text-muted-foreground text-sm">
                Confirme o nome, o fuso horário e as regras da empresa nas definições. {/* i18n */}
              </p>
              <Button asChild variant="outline">
                <Link href="/app/settings">Abrir definições {/* i18n */}</Link>
              </Button>
            </div>
          ) : null}
          {importKind ? <ImportStep kind={importKind} /> : null}
          {active === "convites" ? (
            progress.invitesPending === 0 ? (
              <div className="space-y-3">
                <p className="text-sm font-medium">Todos os convites foram enviados {/* i18n */}</p>
                <Button asChild>
                  <Link href="/app">Ir para Hoje {/* i18n */}</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm">
                  {progress.invitesPending} por enviar. {/* i18n */}
                </p>
                <SendInvitesButton pending={progress.invitesPending} />
                <p className="text-muted-foreground text-xs">
                  Cada trabalhador recebe um link por WhatsApp ou SMS. Nada é instalado. {/* i18n */}
                </p>
              </div>
            )
          ) : null}
        </Card>
      </div>
    </>
  );
}
