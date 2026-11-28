import Link from "next/link";
import { MapPin, SearchX } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";

import { AbsenceForm } from "@/components/worker/absence-form";
import { Button } from "@/components/ui/button";
import { addDays, DEFAULT_TZ, todayIn } from "@/lib/time";
import { siteById, workerShifts } from "@/server/repo/worker-app";
import { requireWorker } from "@/server/worker-session";

export default async function AbsencePage({ searchParams }: { searchParams: Promise<{ shift?: string }> }) {
  const { shift: shiftId } = await searchParams;
  const t = await getTranslations("worker.absence");
  const format = await getFormatter();
  const { workerId, companyId } = await requireWorker();
  const now = Date.now();
  const today = todayIn(DEFAULT_TZ, now);
  const shifts = await workerShifts(companyId, workerId, today, addDays(today, 30));
  const shift = shiftId ? shifts.find((s) => s.id === shiftId && Date.parse(s.endsAt) > now) : undefined;
  const site = shift ? await siteById(companyId, shift.siteId) : null;

  if (!shift || !site) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 p-6 text-center">
        <span className="bg-muted text-muted-foreground flex size-24 items-center justify-center rounded-full">
          <SearchX className="size-12" aria-hidden="true" />
        </span>
        <h1 className="text-xl font-semibold">{t("notFound")}</h1>
        <Button asChild size="touch" className="w-full">
          <Link href="/w">{t("back")}</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-md flex-col gap-4 p-4">
      <section className="bg-card text-card-foreground border-border flex flex-col gap-1 rounded-xl border p-4">
        <p className="text-muted-foreground text-sm font-medium first-letter:uppercase">
          {format.dateTime(new Date(`${shift.date}T00:00:00Z`), {
            weekday: "long",
            day: "numeric",
            month: "short",
            timeZone: "UTC",
          })}
        </p>
        <p className="text-2xl font-semibold tabular-nums">
          {shift.start}–{shift.end}
        </p>
        <p className="flex items-center gap-2 text-base font-medium">
          <MapPin className="size-5 shrink-0" aria-hidden="true" />
          {site.name}
        </p>
      </section>
      <AbsenceForm shiftId={shift.id} />
    </main>
  );
}
