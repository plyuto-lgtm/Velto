import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Check } from "lucide-react";

import { PageHeader } from "@/components/app-shell/page-header";
import { ImportStep } from "@/components/setup/import-step";
import { SendInvitesButton } from "@/components/setup/send-invites-button";
import { activeStep, importKindFor, STEP_KEYS, stepsDone } from "@/components/setup/steps";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { setupProgress } from "@/server/import/import";
import { getSettings } from "@/server/repo/settings";
import { requireOwner } from "@/server/session";

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const { step: raw } = await searchParams;
  const { companyId } = await requireOwner();
  const t = await getTranslations("setup");
  const [settings, progress] = await Promise.all([getSettings(companyId), setupProgress(companyId)]);
  const done = stepsDone(settings.name ?? "", progress);
  const active = activeStep(raw, done);
  const importKind = importKindFor(active);

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <div className="flex flex-col gap-6 p-6 md:flex-row">
        <nav aria-label={t("stepsNav")} className="md:w-56 md:shrink-0">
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
                  <span>{t(`steps.${key}`)}</span>
                  {done[key] ? <span className="sr-only">{t("done")}</span> : null}
                </Link>
              </li>
            ))}
          </ol>
        </nav>

        <Card className="min-w-0 flex-1 gap-4 p-6">
          <h2 className="text-base font-semibold">{t(`steps.${active}`)}</h2>
          {active === "empresa" ? (
            <div className="space-y-3">
              <p className="text-muted-foreground text-sm">{t("company.text")}</p>
              <Button asChild variant="outline">
                <Link href="/app/settings">{t("company.open")}</Link>
              </Button>
            </div>
          ) : null}
          {importKind ? <ImportStep kind={importKind} /> : null}
          {active === "convites" ? (
            progress.invitesPending === 0 ? (
              <div className="space-y-3">
                <p className="text-sm font-medium">{t("invites.allSent")}</p>
                <Button asChild>
                  <Link href="/app">{t("invites.goToday")}</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm">{t("invites.pending", { count: progress.invitesPending })}</p>
                <SendInvitesButton pending={progress.invitesPending} />
                <p className="text-muted-foreground text-xs">{t("invites.note")}</p>
              </div>
            )
          ) : null}
        </Card>
      </div>
    </>
  );
}
