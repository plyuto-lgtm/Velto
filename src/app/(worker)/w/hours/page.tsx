import { Clock } from "lucide-react";

import { siteById, workedHours } from "@/server/repo/worker-app";
import { requireWorker } from "@/server/worker-session";
import { DEFAULT_TZ, todayIn, utcToZoned } from "@/lib/time";

const nf = new Intl.NumberFormat("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default async function HoursPage() {
  const { workerId, companyId } = await requireWorker();
  const month = todayIn().slice(0, 7);
  const rows = (await workedHours(companyId, workerId))
    .filter((r) => r.date.startsWith(month))
    .sort((a, b) => b.in.localeCompare(a.in));
  const total = rows.reduce((sum, r) => sum + r.hours, 0);

  const names = new Map<string, string>();
  for (const id of new Set(rows.map((r) => r.siteId))) {
    names.set(id, (await siteById(companyId, id))?.name ?? "");
  }

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-md flex-col gap-6 p-4">
      <div className="flex flex-col items-center gap-1 py-4">
        <Clock aria-hidden className="text-muted-foreground size-8" />
        <h1 className="text-muted-foreground text-sm">Este mês</h1> {/* i18n */}
        <p className="text-5xl font-semibold tabular-nums">{nf.format(total)} h</p>
      </div>

      {rows.length === 0 ? (
        <p className="text-muted-foreground text-center">Ainda sem horas este mês</p> /* i18n */
      ) : (
        <ul className="divide-border flex flex-col divide-y rounded-lg border">
          {rows.map((r) => {
            const inT = utcToZoned(r.in, DEFAULT_TZ).time;
            const outT = r.out ? utcToZoned(r.out, DEFAULT_TZ).time : null;
            const [, m, d] = r.date.split("-");
            return (
              <li key={r.in} className="flex items-center justify-between gap-3 p-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{names.get(r.siteId)}</p>
                  <p className="text-muted-foreground text-sm tabular-nums">
                    {d}/{m} · {outT ? `${inT}–${outT}` : `${inT}–`}
                  </p>
                </div>
                <p className="shrink-0 font-semibold tabular-nums">
                  {outT ? `${nf.format(r.hours)} h` : "em curso" /* i18n */}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
