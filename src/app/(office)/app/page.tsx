import { CalendarCheck } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell/page-header";
import { isAbsenceReason } from "@/components/cover/labels";
import { EmptyState } from "@/components/empty-state";
import { todayStats, type TodayStat } from "@/components/today/stats";
import { todayStatusMessage, todayStatusVariant } from "@/components/today/status";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { addDays, utcToZoned, weekStart } from "@/lib/time";
import { setupProgress } from "@/server/import/import";
import { store } from "@/server/mock-store";
import { openCover } from "@/server/repo/cover";
import { todayBoard } from "@/server/repo/today";
import { requireOwner } from "@/server/session";

const hhmm = (iso: string) => utcToZoned(iso).time;

function Stat({ label, value, badge, tone }: { label: string; value: number; badge: string; tone: TodayStat["tone"] }) {
  return (
    <div className="border-border bg-card flex flex-col gap-1.5 rounded-lg border px-4 py-3">
      <p className="text-muted-foreground text-xs">{label}</p>
      <div className="flex items-center justify-between gap-2">
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        <Badge variant={tone}>{badge}</Badge>
      </div>
    </div>
  );
}

export default async function TodayPage() {
  const { companyId } = await requireOwner();
  const t = await getTranslations("today");
  const tCover = await getTranslations("cover");
  const format = await getFormatter();
  const [board, progress] = await Promise.all([todayBoard(companyId), setupProgress(companyId)]);
  const needsSetup = progress.sites === 0 || progress.workers === 0;
  const { date, items, counts, openIssues } = board;
  const s = store();
  const siteName = (id: string) => s.sites.find((x) => x.id === id && x.companyId === companyId)?.name ?? "—";
  const workerName = (id: string | null) =>
    id ? (s.workers.find((x) => x.id === id && x.companyId === companyId)?.name ?? "—") : "—";

  const weekEnd = addDays(date, 7);
  const later = (await openCover(companyId)).filter((c) => c.shift.date > date && c.shift.date <= weekEnd).length;
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const longDate = format.dateTime(new Date(Date.UTC(y, m - 1, d, 12)), {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const scheduleHref = `/app/schedule?week=${weekStart(date)}`;

  return (
    <>
      <PageHeader title={t("title")} description={longDate} />
      <div className="space-y-4 p-6">
        {needsSetup ? (
          <Card className="flex-row items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <CardTitle>{t("setup.title")}</CardTitle>
              <CardDescription>{t("setup.description")}</CardDescription>
            </div>
            <Link href="/app/setup" className={buttonVariants({ size: "sm" })}>
              {t("setup.start")}
            </Link>
          </Card>
        ) : progress.invitesPending > 0 ? (
          <p className="text-muted-foreground text-sm">
            <Link href="/app/setup?step=convites" className="underline-offset-4 hover:underline">
              {t("invitesPending", { count: progress.invitesPending })}
            </Link>
          </p>
        ) : null}
        {items.length === 0 ? (
          <EmptyState icon={CalendarCheck} title={t("empty.title")} description={t("empty.description")} />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {todayStats(counts).map((st) => (
                <Stat
                  key={st.key}
                  label={t(`stats.${st.key}`)}
                  value={st.value}
                  tone={st.tone}
                  badge={
                    st.key === "working" || st.key === "done"
                      ? t("stats.of", { total: items.length })
                      : st.value === 0
                        ? t("stats.badge.ok")
                        : t(st.key === "late" ? "stats.badge.attention" : "stats.badge.cover")
                  }
                />
              ))}
            </div>
            {openIssues > 0 ? (
              <p className="text-sm">
                <Link href="/app/issues" className="text-primary underline-offset-4 hover:underline">
                  {t("openIssues", { count: openIssues })}
                </Link>
              </p>
            ) : null}
            <div className="border-border rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("table.status")}</TableHead>
                    <TableHead>{t("table.time")}</TableHead>
                    <TableHead>{t("table.site")}</TableHead>
                    <TableHead>{t("table.worker")}</TableHead>
                    <TableHead>{t("table.checkIn")}</TableHead>
                    <TableHead>{t("table.checkOut")}</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => {
                    const { shift } = item;
                    return (
                      <TableRow key={shift.id}>
                        <TableCell>
                          <Badge variant={todayStatusVariant(item.status)}>
                            {(() => {
                              const msg = todayStatusMessage(item);
                              return msg.key === "lateMin"
                                ? t("status.lateMin", { min: msg.min ?? 0 })
                                : t(`status.${msg.key}`);
                            })()}
                          </Badge>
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
                              {t("absence", {
                                reason: isAbsenceReason(item.absence.reason)
                                  ? tCover(`absenceReason.${item.absence.reason}`)
                                  : item.absence.reason,
                              })}
                            </span>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {item.checkIn ? hhmm(item.checkIn.effectiveTime) : "—"}
                          {item.status === "in" && item.lateMin !== null ? (
                            <span className="text-muted-foreground ml-1 text-xs">
                              {t("lateMin", { min: item.lateMin })}
                            </span>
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
                              {t("open")}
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
              {t("later", { count: later })}
            </Link>
          </p>
        ) : null}
      </div>
    </>
  );
}
