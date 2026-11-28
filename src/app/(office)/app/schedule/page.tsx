import { CalendarDays } from "lucide-react";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/app-shell/page-header";
import { EmptyState } from "@/components/empty-state";
import { ScheduleToolbar } from "@/components/schedule/schedule-toolbar";
import { WeekGrid } from "@/components/schedule/week-grid";
import { WeekNav } from "@/components/schedule/week-nav";
import { buttonVariants } from "@/components/ui/button";
import { addDays, isLocalDate, todayIn, weekStart } from "@/lib/time";
import { isAbsenceReason } from "@/components/cover/labels";
import { openCover } from "@/server/repo/cover";
import { getScheduleView } from "@/server/schedule-view";
import { requireOwner } from "@/server/session";

type Formatter = Awaited<ReturnType<typeof getFormatter>>;

function formatRange(format: Formatter, monday: string): string {
  const end = addDays(monday, 6);
  const fmt = (d: string, withYear: boolean) =>
    format
      .dateTime(new Date(`${d}T00:00:00Z`), {
        day: "numeric",
        month: "short",
        ...(withYear ? { year: "numeric" } : {}),
        timeZone: "UTC",
      })
      .replace(/\./g, "")
      .replace(/ de /g, " ");
  return `${fmt(monday, false)} – ${fmt(end, true)}`;
}

function coverLine(format: Formatter, shift: { date: string; start: string }, site: string): string {
  const d = format
    .dateTime(new Date(`${shift.date}T00:00:00Z`), {
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
      timeZone: "UTC",
    })
    .replace(/\./g, "")
    .replace(", ", " ");
  return `${d} ${shift.start} ${site}`.trim();
}

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string; view?: string }>;
}) {
  const { week, view: viewParam } = await searchParams;
  const monday = weekStart(week && isLocalDate(week) ? week : todayIn());
  const mode = viewParam === "worker" ? "worker" : "site";

  const t = await getTranslations("schedule");
  const tCover = await getTranslations("cover");
  const format = await getFormatter();

  const { companyId } = await requireOwner();
  const view = await getScheduleView(companyId, monday);
  const today = todayIn();
  const limit = addDays(today, 7);
  const cover = (await openCover(companyId)).filter((c) => c.shift.date <= limit);

  const header = (
    <PageHeader
      title={t("page.title")}
      description={formatRange(format, monday)}
      actions={
        <>
          <Link href="/app/setup?step=horario" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            {t("page.import")}
          </Link>
          <WeekNav weekStart={monday} mode={mode} />
        </>
      }
    />
  );

  if (view.sites.length === 0 || view.workers.length === 0) {
    return (
      <>
        {header}
        <EmptyState
          icon={CalendarDays}
          title={t("page.emptyTitle")}
          description={t("page.emptyDescription")}
          action={
            <div className="flex items-center gap-2">
              <Link href="/app/sites" className={buttonVariants({ variant: "outline", size: "sm" })}>
                {t("page.sites")}
              </Link>
              <Link href="/app/workers" className={buttonVariants({ variant: "outline", size: "sm" })}>
                {t("page.workers")}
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
        {cover.length > 0 ? (
          <div
            role="status"
            className="bg-warning/10 border-warning/30 grid gap-0.5 rounded-md border px-3 py-2 text-sm"
          >
            <p className="font-medium">{t("page.uncoveredCount", { count: cover.length })}</p>
            <ul>
              {cover.slice(0, 3).map(({ shift, absence }) => (
                <li key={shift.id} className="truncate">
                  <Link
                    href={`/app/schedule?week=${weekStart(shift.date)}`}
                    className="focus-visible:ring-ring/50 rounded underline-offset-2 hover:underline focus-visible:ring-[3px]"
                  >
                    {coverLine(format, shift, view.sites.find((x) => x.id === shift.siteId)?.name ?? "")}
                    {absence
                      ? ` · ${t("page.absence", {
                          reason: isAbsenceReason(absence.reason)
                            ? tCover(`absenceReason.${absence.reason}`)
                            : absence.reason,
                        })}`
                      : ""}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <ScheduleToolbar view={view} />
        <WeekGrid view={view} mode={mode} />
      </div>
    </>
  );
}
