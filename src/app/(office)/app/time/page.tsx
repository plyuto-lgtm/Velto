import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";

import { PageHeader } from "@/components/app-shell/page-header";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { EmptyState } from "@/components/empty-state";
import { CorrectRecordButton } from "@/components/time/correct-record-button";
import type { HistoryEntry } from "@/components/time/correct-record-sheet";
import { formatDiff, formatHours, isMonth, monthLabel, shiftMonth } from "@/components/time/format";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  deviatesFromPlan,
  filterByStatus,
  groupByWorker,
  monthStatus,
  parseStatus,
  statusCounts,
  type RecordStatus,
} from "@/components/time/records";
import { todayIn, utcToZoned } from "@/lib/time";
import { store } from "@/server/mock-store";
import {
  eventHistory,
  monthRange,
  monthSummary,
  needsReview,
  timeRecords,
  type MonthRow,
  type RecordFlag,
  type TimeRecord,
} from "@/server/repo/time-records";
import { getSettings } from "@/server/repo/settings";
import { requireOwner } from "@/server/session";
import type { ClockEvent } from "@/server/types";
import { cn } from "@/lib/utils";

type Row = TimeRecord & {
  plan: { startsAt: string; endsAt: string; start: string; end: string } | null;
  workerName: string;
  siteName: string;
  history: { in: HistoryEntry[]; out: HistoryEntry[] };
};

function TimeCell({ actual, late, planned }: { actual: string; late: boolean; planned: string | null }) {
  return (
    <div className="flex flex-col items-end leading-tight">
      <span className={late ? "text-destructive" : undefined}>{actual}</span>
      {planned ? <span className="text-muted-foreground text-xs">{planned}</span> : null}
    </div>
  );
}

function toHistory(events: ClockEvent[]): HistoryEntry[] {
  return events.map((e) => ({
    time: utcToZoned(e.effectiveTime).time,
    method: e.corrects ? null : e.method === "qr" ? "qr" : "owner",
    reason: e.reason,
    recordedOn: utcToZoned(e.serverTime).date.split("-").reverse().join("/"),
    original: e.corrects === null,
  }));
}

export default async function TimePage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; worker?: string; status?: string }>;
}) {
  const { companyId } = await requireOwner();
  const t = await getTranslations("time");
  const locale = await getLocale();
  const sp = await searchParams;
  const month = isMonth(sp.month) ? sp.month : todayIn().slice(0, 7);
  const workerFilter = sp.worker || undefined;
  const status = parseStatus(sp.status);
  const { from, to } = monthRange(month);
  const s = store();

  const [summary, records, settings] = await Promise.all([
    monthSummary(companyId, month),
    timeRecords(companyId, { from, to, workerId: workerFilter }),
    getSettings(companyId),
  ]);

  const workerName = (id: string) => s.workers.find((w) => w.id === id && w.companyId === companyId)?.name ?? "";
  const siteName = (id: string) => s.sites.find((x) => x.id === id && x.companyId === companyId)?.name ?? "";

  const sorted = [...records].sort((a, b) => {
    const ra = needsReview(a) ? 0 : 1;
    const rb = needsReview(b) ? 0 : 1;
    return ra - rb || a.date.localeCompare(b.date) || a.in.localeCompare(b.in);
  });
  const counts = statusCounts(sorted);
  const visible = filterByStatus(sorted, status);
  const rows: Row[] = await Promise.all(
    visible.map(async (r) => {
      const sh = r.shiftId ? s.shifts.find((x) => x.id === r.shiftId) : undefined;
      return {
        ...r,
        plan: sh ? { startsAt: sh.startsAt, endsAt: sh.endsAt, start: sh.start, end: sh.end } : null,
        workerName: workerName(r.workerId),
        siteName: siteName(r.siteId),
        history: {
          in: toHistory(await eventHistory(companyId, r.inId)),
          out: r.outId ? toHistory(await eventHistory(companyId, r.outId)) : [],
        },
      };
    }),
  );
  const groups = groupByWorker(rows);
  const ms = monthStatus(summary);

  const href = (m: string, worker?: string, st: RecordStatus = "all") =>
    `/app/time?month=${m}${worker ? `&worker=${worker}` : ""}${st !== "all" ? `&status=${st}` : ""}`;
  const exportHref = (detail: boolean) => `/app/time/export?month=${month}${detail ? "&detail=1" : ""}`;
  const navLink = cn(buttonVariants({ variant: "outline", size: "icon" }));

  const summaryColumns: Array<DataTableColumn<MonthRow>> = [
    {
      key: "worker",
      header: t("columns.worker"),
      cell: (r) => (
        <Link
          href={href(month, r.workerId)}
          className="focus-visible:ring-ring/50 rounded-xs font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-[3px]"
        >
          {r.name}
        </Link>
      ),
    },
    {
      key: "planned",
      header: t("columns.planned"),
      align: "right",
      cell: (r) => formatHours(r.plannedHours, locale),
    },
    {
      key: "worked",
      header: t("columns.worked"),
      align: "right",
      cell: (r) => formatHours(r.workedHours, locale),
    },
    {
      key: "diff",
      header: t("columns.diff"),
      align: "right",
      cell: (r) => {
        const d = r.workedHours - r.plannedHours;
        return (
          <span className={Math.abs(d) < 0.05 ? "text-muted-foreground" : undefined}>{formatDiff(d, locale)}</span>
        );
      },
    },
    { key: "absences", header: t("columns.absences"), align: "right", cell: (r) => r.absences },
    {
      key: "review",
      header: t("columns.toReview"),
      align: "right",
      cell: (r) =>
        r.toReview > 0 ? (
          <Badge variant="warning">{r.toReview}</Badge>
        ) : (
          <span className="text-muted-foreground">0</span>
        ),
    },
  ];

  const recordColumns: Array<DataTableColumn<Row>> = [
    { key: "date", header: t("columns.date"), cell: (r) => r.date.split("-").reverse().join("/") },
    { key: "site", header: t("columns.site"), cell: (r) => r.siteName },
    {
      key: "in",
      header: t("columns.in"),
      align: "right",
      cell: (r) => (
        <TimeCell
          actual={utcToZoned(r.in).time}
          late={!!r.plan && deviatesFromPlan(r.in, r.plan.startsAt, settings.lateThresholdMin)}
          planned={r.plan ? t("records.planned", { start: r.plan.start, end: r.plan.end }) : null}
        />
      ),
    },
    {
      key: "out",
      header: t("columns.out"),
      align: "right",
      cell: (r) =>
        r.out ? (
          <TimeCell
            actual={utcToZoned(r.out).time}
            late={!!r.plan && deviatesFromPlan(r.out, r.plan.endsAt, settings.lateThresholdMin)}
            planned={null}
          />
        ) : (
          <Badge variant="warning">{t("flags.missing_out")}</Badge>
        ),
    },
    {
      key: "hours",
      header: t("columns.hours"),
      align: "right",
      cell: (r) => (r.out ? formatHours(r.roundedHours, locale) : "—"),
    },
    {
      key: "planned",
      header: t("columns.planned"),
      align: "right",
      cell: (r) =>
        r.plannedHours === null ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          formatHours(r.plannedHours, locale)
        ),
    },
    {
      key: "flags",
      header: t("columns.notes"),
      cell: (r) => (
        <div className="flex flex-wrap gap-1">
          {r.flags
            .filter((f): f is Exclude<RecordFlag, "missing_out"> => f !== "missing_out")
            .map((f) => (
              <Badge key={f} variant={f === "edited" ? "secondary" : "warning"}>
                {t(`flags.${f}`)}
              </Badge>
            ))}
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <CorrectRecordButton
          workerName={r.workerName}
          siteName={r.siteName}
          workerId={r.workerId}
          siteId={r.siteId}
          shiftId={r.shiftId}
          inId={r.inId}
          outId={r.outId}
          inLocal={utcToZoned(r.in)}
          outLocal={r.out ? utcToZoned(r.out) : null}
          history={r.history}
        />
      ),
    },
  ];

  const label = monthLabel(month, locale);
  const filteredName = workerFilter ? workerName(workerFilter) : "";

  return (
    <>
      <PageHeader
        title={t("title")}
        description={label}
        actions={
          <>
            <Link href={href(shiftMonth(month, -1))} className={navLink} aria-label={t("prevMonth")}>
              <ChevronLeft aria-hidden="true" />
            </Link>
            <Link href={href(shiftMonth(month, 1))} className={navLink} aria-label={t("nextMonth")}>
              <ChevronRight aria-hidden="true" />
            </Link>
          </>
        }
      />
      <div className="grid gap-6 p-6">
        <Card className="flex-row flex-wrap items-center justify-between gap-4 p-4">
          <div className="grid gap-1">
            <div className="flex items-center gap-2">
              <CardTitle>{t("monthStatus.title")}</CardTitle>
              {ms.ready ? (
                <Badge variant="success">{t("monthStatus.ready")}</Badge>
              ) : (
                <Badge variant="warning">{t("monthStatus.review", { count: ms.toReview })}</Badge>
              )}
            </div>
            <p className="text-muted-foreground text-[13px] tabular-nums">
              {t("monthStatus.hours", {
                worked: formatHours(ms.worked, locale),
                planned: formatHours(ms.planned, locale),
              })}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={exportHref(false)} download className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Download aria-hidden="true" />
              {t("exportSummary")}
            </a>
            <a href={exportHref(true)} download className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Download aria-hidden="true" />
              {t("exportDetail")}
            </a>
          </div>
        </Card>

        <Card className="gap-3 p-4">
          <CardTitle>{t("summary.title")}</CardTitle>
          <DataTable
            caption={t("summary.caption")}
            columns={summaryColumns}
            rows={summary}
            getRowKey={(r) => r.workerId}
            empty={<EmptyState title={t("summary.empty")} />}
          />
        </Card>

        <Card className="gap-3 p-4">
          <div className="flex items-center justify-between gap-3">
            <CardTitle>
              {t("records.title")}
              {filteredName ? <span className="text-muted-foreground font-normal"> · {filteredName}</span> : null}
            </CardTitle>
            {workerFilter ? (
              <Link
                href={href(month, undefined, status)}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {t("records.all")}
              </Link>
            ) : null}
          </div>
          <nav aria-label={t("status.tabs")} className="flex flex-wrap gap-1">
            {(["all", "review", "ok"] as const).map((k) => (
              <Link
                key={k}
                href={href(month, workerFilter, k)}
                aria-current={status === k ? "page" : undefined}
                className={cn(
                  buttonVariants({ variant: status === k ? "secondary" : "ghost", size: "sm" }),
                  "tabular-nums",
                )}
              >
                {t(`status.${k}`, { n: counts[k] })}
              </Link>
            ))}
          </nav>
          {groups.length === 0 ? (
            <EmptyState title={t("records.empty")} />
          ) : (
            <Table>
              <caption className="sr-only">{t("records.caption")}</caption>
              <TableHeader>
                <TableRow>
                  {recordColumns.map((c) => (
                    <TableHead key={c.key} className={c.align === "right" ? "text-right" : undefined}>
                      {c.header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              {groups.map((g) => (
                <TableBody key={g.workerId}>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableCell colSpan={recordColumns.length} className="font-medium">
                      {t("records.group", {
                        name: workerName(g.workerId),
                        count: g.count,
                        hours: formatHours(g.hours, locale),
                      })}
                    </TableCell>
                  </TableRow>
                  {g.rows.map((r) => (
                    <TableRow key={r.inId}>
                      {recordColumns.map((c) => (
                        <TableCell key={c.key} className={c.align === "right" ? "text-right tabular-nums" : undefined}>
                          {c.cell(r)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </>
  );
}
