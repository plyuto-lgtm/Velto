import { headers } from "next/headers";
import Link from "next/link";
import { CalendarPlus, MapPin } from "lucide-react";

import { CopyLinkButton } from "@/components/worker/copy-link-button";
import { Button } from "@/components/ui/button";
import { calendarUrls } from "@/lib/calendar-url";
import { addDays, todayIn } from "@/lib/time";
import { siteById, workerShifts } from "@/server/repo/worker-app";
import { requireWorker } from "@/server/worker-session";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]; // i18n
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]; // i18n

function dayLabel(date: string, today: string): string {
  if (date === today) return "Hoje"; // i18n
  if (date === addDays(today, 1)) return "Amanhã"; // i18n
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${WEEKDAYS[wd]} ${d} ${MONTHS[m - 1]}`;
}

export default async function WeekPage() {
  const { workerId, companyId, worker } = await requireWorker();
  const now = Date.now();
  const today = todayIn();
  const shifts = await workerShifts(companyId, workerId, today, addDays(today, 13));

  const sites = new Map<string, { name: string; address: string }>();
  for (const id of new Set(shifts.map((s) => s.siteId))) {
    const site = await siteById(companyId, id);
    if (site) sites.set(id, site);
  }

  const days = new Map<string, typeof shifts>();
  for (const s of shifts) days.set(s.date, [...(days.get(s.date) ?? []), s]);

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "https";
  const urls = calendarUrls(host, worker.calendarToken, proto);

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-md flex-col gap-6 p-4">
      <h1 className="text-lg font-semibold">Próximos turnos</h1> {/* i18n */}
      {days.size === 0 ? (
        <p className="text-muted-foreground py-8 text-center">Sem turnos nas próximas 2 semanas</p> /* i18n */
      ) : (
        [...days.entries()].map(([date, list]) => (
          <section key={date} className="flex flex-col gap-2">
            <h2 className="text-muted-foreground text-sm font-medium">{dayLabel(date, today)}</h2>
            <ul className="flex flex-col gap-2">
              {list.map((s) => {
                const site = sites.get(s.siteId);
                return (
                  <li key={s.id} className="bg-card text-card-foreground flex flex-col gap-1 rounded-lg border p-4">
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
                        Não posso ir {/* i18n */}
                      </Link>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
      <div className="mt-auto flex flex-col items-center gap-1 pt-4">
        <Button asChild size="touch" variant="secondary" className="w-full">
          <Link href={urls.webcal}>
            <CalendarPlus aria-hidden className="size-6" />
            Adicionar ao meu calendário {/* i18n */}
          </Link>
        </Button>
        <CopyLinkButton url={urls.https} />
      </div>
    </main>
  );
}
