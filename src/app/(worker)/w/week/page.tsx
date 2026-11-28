import { headers } from "next/headers";
import Link from "next/link";
import { CalendarPlus, MapPin } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";

import { DateTile } from "@/components/worker/date-tile";
import { WeekStrip, type StripDay } from "@/components/worker/week-strip";
import { CopyLinkButton } from "@/components/worker/copy-link-button";
import { Button } from "@/components/ui/button";
import { calendarUrls } from "@/lib/calendar-url";
import { addDays, todayIn } from "@/lib/time";
import { dayAnchor, groupByDate, hasShiftMap, rollingDays } from "@/lib/week-strip";
import { siteById, workerShifts } from "@/server/repo/worker-app";
import { requireWorker } from "@/server/worker-session";

export default async function WeekPage() {
  const t = await getTranslations("worker.week");
  const format = await getFormatter();
  const dayLabel = (date: string, today: string): string => {
    if (date === today) return t("today");
    if (date === addDays(today, 1)) return t("tomorrow");
    return format.dateTime(new Date(`${date}T00:00:00Z`), {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  };
  const { workerId, companyId, worker } = await requireWorker();
  const now = Date.now();
  const today = todayIn();
  const shifts = await workerShifts(companyId, workerId, today, addDays(today, 13));

  const sites = new Map<string, { name: string; address: string }>();
  for (const id of new Set(shifts.map((s) => s.siteId))) {
    const site = await siteById(companyId, id);
    if (site) sites.set(id, site);
  }

  const byDay = groupByDate(shifts);
  const allDates = rollingDays(today, 14);
  const hasShift = hasShiftMap(allDates, shifts);
  const parts = (date: string) => {
    const d = new Date(`${date}T00:00:00Z`);
    return {
      // Tile is 56px: keep 3 letters ("sáb", "Sat") whatever the locale's short form is.
      weekday: format.dateTime(d, { weekday: "short", timeZone: "UTC" }).replace(".", "").slice(0, 3),
      letter: format.dateTime(d, { weekday: "narrow", timeZone: "UTC" }),
      day: d.getUTCDate(),
    };
  };
  const strip: StripDay[] = allDates.slice(0, 7).map((date) => ({
    date,
    letter: parts(date).letter,
    day: parts(date).day,
    label: dayLabel(date, today),
    today: date === today,
    hasShift: hasShift[date] ?? false,
  }));

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "https";
  const urls = calendarUrls(host, worker.calendarToken, proto);

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-md flex-col gap-6 p-4">
      <h1 className="text-lg font-semibold">{t("title")}</h1>
      <WeekStrip days={strip} ariaLabel={t("stripLabel")} />
      <ol className="flex flex-col gap-3">
        {allDates.map((date) => {
          const list = byDay.get(date) ?? [];
          const p = parts(date);
          return (
            <li key={date} id={dayAnchor(date)} className="flex scroll-mt-4 items-start gap-3">
              <DateTile weekday={p.weekday} day={p.day} today={date === today} />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <h2 className="sr-only">{dayLabel(date, today)}</h2>
                {list.length === 0 ? (
                  <p className="text-muted-foreground flex min-h-14 items-center text-sm">{t("dayOff")}</p>
                ) : (
                  list.map((s) => {
                    const site = sites.get(s.siteId);
                    return (
                      <div
                        key={s.id}
                        className="bg-card text-card-foreground flex flex-col gap-1 rounded-lg border p-3"
                      >
                        <p className="text-xl font-semibold tabular-nums">
                          {s.start}–{s.end}
                        </p>
                        <p className="font-medium">{site?.name}</p>
                        <p className="text-muted-foreground flex items-start gap-1.5 text-sm">
                          <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
                          <span>{site?.address}</span>
                        </p>
                        {Date.parse(s.startsAt) > now ? (
                          <Link
                            href={`/w/absence?shift=${s.id}`}
                            className="text-primary focus-visible:ring-ring/50 -mb-2 flex min-h-11 w-fit items-center rounded-md text-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-[3px]"
                          >
                            {t("cantGo")}
                          </Link>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <div className="mt-auto flex flex-col items-center gap-1 pt-4">
        <Button asChild size="touch" variant="secondary" className="w-full">
          <Link href={urls.webcal}>
            <CalendarPlus aria-hidden className="size-6" />
            {t("addToCalendar")}
          </Link>
        </Button>
        <CopyLinkButton url={urls.https} />
      </div>
    </main>
  );
}
