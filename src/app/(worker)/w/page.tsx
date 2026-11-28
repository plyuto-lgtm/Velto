import Link from "next/link";
import { AlertTriangle, CalendarDays, CalendarX2, KeyRound, MapPin, QrCode } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";

import { DateTile } from "@/components/worker/date-tile";
import { ShiftLive } from "@/components/worker/shift-live";
import { WorkerChecklist } from "@/components/worker/checklist";
import { buttonVariants } from "@/components/ui/button";
import { addDays, DEFAULT_TZ, todayIn, utcToZoned } from "@/lib/time";
import { cn } from "@/lib/utils";
import { listChecklist } from "@/server/repo/sites";
import { completionsFor, openCheckIn, siteById, workerShifts } from "@/server/repo/worker-app";
import { requireWorker } from "@/server/worker-session";

export default async function WorkerToday() {
  const t = await getTranslations("worker.today");
  const format = await getFormatter();
  const { workerId, companyId, worker } = await requireWorker();
  const now = Date.now();
  const today = todayIn(DEFAULT_TZ, now);
  const tomorrow = addDays(today, 1);

  const shifts = await workerShifts(companyId, workerId, today, tomorrow);
  const upcoming = shifts.filter((s) => s.date === today && Date.parse(s.endsAt) > now);
  const shift = upcoming[0] ?? shifts.find((s) => s.date === tomorrow) ?? null;
  const firstName = worker.name.split(" ")[0] ?? "";

  const todayDate = new Date(`${today}T00:00:00Z`);
  const header = (
    <header className="flex items-center gap-3">
      <DateTile
        weekday={format.dateTime(todayDate, { weekday: "short", timeZone: "UTC" })}
        day={todayDate.getUTCDate()}
        today
      />
      <div className="flex flex-col gap-0.5">
        <p className="text-muted-foreground text-sm">{t("greeting", { name: firstName })}</p>
        <p className="text-base font-medium first-letter:uppercase">
          {format.dateTime(todayDate, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}
        </p>
      </div>
    </header>
  );

  const site = shift ? await siteById(companyId, shift.siteId) : null;

  if (!shift || !site) {
    return (
      <main className="flex flex-col gap-6 p-4">
        {header}
        <div className="flex flex-col items-center gap-6 py-12 text-center">
          <span className="bg-muted text-muted-foreground flex size-24 items-center justify-center rounded-full">
            <CalendarDays className="size-12" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-semibold">{t("noShifts")}</h1>
          <Link href="/w/week" className={cn(buttonVariants({ size: "touch", variant: "secondary" }), "w-full")}>
            <CalendarDays aria-hidden="true" className="size-6" />
            {t("viewWeek")}
          </Link>
        </div>
      </main>
    );
  }

  const isToday = shift.date === today;
  const open = await openCheckIn(companyId, workerId);
  const here = open && open.siteId === site.id ? open : null;
  const [items, completions] = isToday
    ? await Promise.all([listChecklist(companyId, site.id), completionsFor(companyId, shift.id)])
    : [[], []];
  const doneItemIds = completions.map((c) => c.checklistItemId);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.address)}`;

  return (
    <main className="flex flex-col gap-4 p-4">
      {header}

      <section className="bg-card text-card-foreground border-border flex flex-col gap-4 rounded-xl border p-4">
        {!isToday ? <p className="text-muted-foreground text-sm font-medium">{t("tomorrow")}</p> : null}
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl leading-tight font-semibold">{site.name}</h1>
          <p className="text-xl font-medium tabular-nums">
            {shift.start}–{shift.end}
          </p>
        </div>
        <ShiftLive
          nowIso={new Date(now).toISOString()}
          startsAt={shift.startsAt}
          endsAt={shift.endsAt}
          checkedInAt={isToday && here ? here.effectiveTime : null}
          checkedInLabel={isToday && here ? utcToZoned(here.effectiveTime).time : null}
          tasksDone={items.filter((i) => doneItemIds.includes(i.id)).length}
          tasksTotal={items.length}
        />
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary focus-visible:ring-ring/50 flex min-h-14 items-center gap-3 rounded-md text-base underline underline-offset-4 outline-none focus-visible:ring-[3px]"
        >
          <MapPin className="size-6 shrink-0" aria-hidden="true" />
          {site.address}
        </a>
        {isToday && site.accessNotes ? (
          <div className="bg-muted flex items-start gap-3 rounded-lg p-3">
            <KeyRound className="mt-0.5 size-6 shrink-0" aria-hidden="true" />
            <p className="text-base whitespace-pre-wrap">{site.accessNotes}</p>
          </div>
        ) : null}
        {Date.parse(shift.startsAt) > now ? (
          <Link
            href={`/w/absence?shift=${shift.id}`}
            className={cn(buttonVariants({ size: "touch", variant: "outline" }), "w-full")}
          >
            <CalendarX2 className="size-6" aria-hidden="true" />
            {t("cantGo")}
          </Link>
        ) : null}
      </section>

      {isToday ? (
        <>
          <div className="border-border flex items-center gap-3 rounded-xl border border-dashed p-4">
            <QrCode className="text-primary size-10 shrink-0" aria-hidden="true" />
            <p className="text-base font-medium">{t("scanHint")}</p>
          </div>

          <WorkerChecklist shiftId={shift.id} items={items} doneItemIds={doneItemIds} />

          <Link
            href={`/w/report?site=${site.id}&shift=${shift.id}`}
            className={cn(buttonVariants({ size: "touch", variant: "secondary" }), "w-full")}
          >
            <AlertTriangle className="size-6" aria-hidden="true" />
            {t("reportProblem")}
          </Link>
        </>
      ) : null}
    </main>
  );
}
