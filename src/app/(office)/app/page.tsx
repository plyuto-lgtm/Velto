import { CalendarCheck } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell/page-header";
import { absenceReasonLabel } from "@/components/cover/labels";
import { EmptyState } from "@/components/empty-state";
import { todayStatusLabel, todayStatusVariant } from "@/components/today/status";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { addDays, utcToZoned, weekStart } from "@/lib/time";
import { cn } from "@/lib/utils";
import { setupProgress } from "@/server/import/import";
import { store } from "@/server/mock-store";
import { openCover } from "@/server/repo/cover";
import { todayBoard } from "@/server/repo/today";
import { requireOwner } from "@/server/session";

function longDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return new Intl.DateTimeFormat("pt-PT", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(Date.UTC(y, m - 1, d, 12)));
}

const hhmm = (iso: string) => utcToZoned(iso).time;

function Stat({ label, value, total, tone }: { label: string; value: number; total?: number; tone?: string }) {
  return (
    <div className="border-border bg-card rounded-lg border px-4 py-3">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className={cn("text-2xl font-semibold tabular-nums", tone)}>
        {value}
        {total !== undefined ? (
          <span className="text-muted-foreground text-sm font-normal"> de {total}</span> // i18n
        ) : null}
      </p>
    </div>
  );
}

export default async function TodayPage() {
  const { companyId } = await requireOwner();
  const [board, progress] = await Promise.all([todayBoard(companyId), setupProgress(companyId)]);
  const needsSetup = progress.sites === 0 || progress.workers === 0;
  const { date, items, counts, openIssues } = board;
  const s = store();
  const siteName = (id: string) => s.sites.find((x) => x.id === id && x.companyId === companyId)?.name ?? "—";
  const workerName = (id: string | null) =>
    id ? (s.workers.find((x) => x.id === id && x.companyId === companyId)?.name ?? "—") : "—";

  const weekEnd = addDays(date, 7);
  const later = (await openCover(companyId)).filter((c) => c.shift.date > date && c.shift.date <= weekEnd).length;
  const scheduleHref = `/app/schedule?week=${weekStart(date)}`;

  return (
    <>
      <PageHeader title="Hoje" /* i18n */ description={longDate(date)} />
      <div className="space-y-4 p-6">
        {needsSetup ? (
          <Card className="flex-row items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <CardTitle>Configure a sua empresa {/* i18n */}</CardTitle>
              <CardDescription>Importe locais, trabalhadores e horário a partir do Excel. {/* i18n */}</CardDescription>
            </div>
            <Link href="/app/setup" className={buttonVariants({ size: "sm" })}>
              Começar {/* i18n */}
            </Link>
          </Card>
        ) : progress.invitesPending > 0 ? (
          <p className="text-muted-foreground text-sm">
            <Link href="/app/setup?step=convites" className="underline-offset-4 hover:underline">
              {progress.invitesPending}{" "}
              {progress.invitesPending === 1 ? "trabalhador ainda sem convite" : "trabalhadores ainda sem convite"}{" "}
              {/* i18n */}
            </Link>
          </p>
        ) : null}
        {items.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="Sem turnos hoje" // i18n
            description="Os turnos de hoje aparecem aqui, com atrasos e faltas no topo." // i18n
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat
                label="Atrasados"
                /* i18n */ value={counts.late}
                tone={counts.late > 0 ? "text-destructive" : undefined}
              />
              <Stat
                label="Por cobrir" // i18n
                value={counts.uncovered}
                tone={counts.uncovered > 0 ? "text-warning" : undefined}
              />
              <Stat label="Em curso" /* i18n */ value={counts.in} total={items.length} />
              <Stat label="Concluídos" /* i18n */ value={counts.done} total={items.length} />
            </div>
            {openIssues > 0 ? (
              <p className="text-sm">
                <Link href="/app/issues" className="text-primary underline-offset-4 hover:underline">
                  {openIssues} {openIssues === 1 ? "ocorrência aberta" : "ocorrências abertas"} {/* i18n */}
                </Link>
              </p>
            ) : null}
            <div className="border-border rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Estado</TableHead>
                    <TableHead>Horário</TableHead>
                    <TableHead>Local</TableHead>
                    <TableHead>Trabalhador</TableHead>
                    <TableHead>Entrada</TableHead>
                    <TableHead>Saída</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => {
                    const { shift } = item;
                    return (
                      <TableRow key={shift.id}>
                        <TableCell>
                          <Badge variant={todayStatusVariant(item.status)}>{todayStatusLabel(item)}</Badge>
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {shift.start}–{shift.end}
                        </TableCell>
                        <TableCell>{siteName(shift.siteId)}</TableCell>
                        <TableCell>
                          {shift.workerId ? (
                            <Link
                              href={`/app/workers/${shift.workerId}`}
                              className="underline-offset-4 hover:underline"
                            >
                              {workerName(shift.workerId)}
                            </Link>
                          ) : item.absence ? (
                            <span className="text-muted-foreground text-xs">
                              Falta: {absenceReasonLabel[item.absence.reason]} {/* i18n */}
                            </span>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {item.checkIn ? hhmm(item.checkIn.effectiveTime) : "—"}
                          {item.status === "in" && item.lateMin !== null ? (
                            <span className="text-muted-foreground ml-1 text-xs">+{item.lateMin} min</span>
                          ) : null}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {item.checkOut ? hhmm(item.checkOut.effectiveTime) : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          {item.status === "late" || item.status === "uncovered" ? (
                            <Link
                              href={scheduleHref}
                              className="text-primary text-sm underline-offset-4 hover:underline"
                            >
                              Abrir {/* i18n */}
                            </Link>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </>
        )}
        {later > 0 ? (
          <p className="text-muted-foreground text-sm">
            <Link href="/app/schedule" className="underline-offset-4 hover:underline">
              Mais {later} {later === 1 ? "turno" : "turnos"} por cobrir esta semana {/* i18n */}
            </Link>
          </p>
        ) : null}
      </div>
    </>
  );
}
