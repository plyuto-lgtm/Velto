import { CalendarDays } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell/page-header";
import { EmptyState } from "@/components/empty-state";
import { ScheduleToolbar } from "@/components/schedule/schedule-toolbar";
import { WeekGrid } from "@/components/schedule/week-grid";
import { WeekNav } from "@/components/schedule/week-nav";
import { buttonVariants } from "@/components/ui/button";
import { addDays, isLocalDate, todayIn, weekStart } from "@/lib/time";
import { getScheduleView } from "@/server/schedule-view";
import { requireOwner } from "@/server/session";

function formatRange(monday: string): string {
  const end = addDays(monday, 6);
  const fmt = (d: string, withYear: boolean) =>
    new Intl.DateTimeFormat("pt-PT", {
      day: "numeric",
      month: "short",
      ...(withYear ? { year: "numeric" } : {}),
      timeZone: "UTC",
    })
      .format(new Date(`${d}T00:00:00Z`))
      .replace(/\./g, "")
      .replace(/ de /g, " ");
  return `${fmt(monday, false)} – ${fmt(end, true)}`;
}

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string; view?: string }>;
}) {
  const { week, view: viewParam } = await searchParams;
  const monday = weekStart(week && isLocalDate(week) ? week : todayIn());
  const mode = viewParam === "worker" ? "worker" : "site";

  const { companyId } = await requireOwner();
  const view = await getScheduleView(companyId, monday);

  const header = (
    <PageHeader
      title="Horário" /* i18n */
      description={formatRange(monday)}
      actions={<WeekNav weekStart={monday} mode={mode} />}
    />
  );

  if (view.sites.length === 0 || view.workers.length === 0) {
    return (
      <>
        {header}
        <EmptyState
          icon={CalendarDays}
          title="Ainda não pode planear turnos" // i18n
          description="Adicione pelo menos um local e um trabalhador para planear a semana." // i18n
          action={
            <div className="flex items-center gap-2">
              <Link href="/app/sites" className={buttonVariants({ variant: "outline", size: "sm" })}>
                Locais {/* i18n */}
              </Link>
              <Link href="/app/workers" className={buttonVariants({ variant: "outline", size: "sm" })}>
                Trabalhadores {/* i18n */}
              </Link>
            </div>
          }
        />
      </>
    );
  }

  return (
    <>
      {header}
      <div className="flex flex-col gap-3 p-6">
        <ScheduleToolbar view={view} />
        <WeekGrid view={view} mode={mode} />
      </div>
    </>
  );
}
