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
import { requireOwner } from "@/server/session";
import type { ClockEvent } from "@/server/types";
import { cn } from "@/lib/utils";

type Row = TimeRecord & { workerName: string; siteName: string; history: { in: HistoryEntry[]; out: HistoryEntry[] } };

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
  searchParams: Promise<{ month?: string; worker?: string }>;
}) {
  const { companyId } = await requireOwner();
  const t = await getTranslations("time");
  const locale = await getLocale();
  const sp = await searchParams;
  const month = isMonth(sp.month) ? sp.month : todayIn().slice(0, 7);
  const workerFilter = sp.worker || undefined;
  const { from, to } = monthRange(month);
  const s = store();

  const [summary, records] = await Promise.all([
    monthSummary(companyId, month),
    timeRecords(companyId, { from, to, workerId: workerFilter }),
  ]);

  const workerName = (id: string) => s.workers.find((w) => w.id === id && w.companyId === companyId)?.name ?? "";
  const siteName = (id: string) => s.sites.find((x) => x.id === id && x.companyId === companyId)?.name ?? "";

  const sorted = [...records].sort((a, b) => {
    const ra = needsReview(a) ? 0 : 1;
    const rb = needsReview(b) ? 0 : 1;
    return ra - rb || a.date.localeCompare(b.date) || a.in.localeCompare(b.in);
  });
  const rows: Row[] = await Promise.all(
    sorted.map(async (r) => ({
      ...r,
      workerName: workerName(r.workerId),
      siteName: siteName(r.siteId),
      history: {
        in: toHistory(await eventHistory(companyId, r.inId)),
        out: r.outId ? toHistory(await eventHistory(companyId, r.outId)) : [],
      },
    })),
  );

  const href = (m: string, worker?: string) => `/app/time?month=${m}${worker ? `&worker=${worker}` : ""}`;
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
    { key: "worker", header: t("columns.worker"), cell: (r) => r.workerName },
    { key: "site", header: t("columns.site"), cell: (r) => r.siteName },
    { key: "in", header: t("columns.in"), align: "right", cell: (r) => utcToZoned(r.in).time },
    {
      key: "out",
      header: t("columns.out"),
      align: "right",
      cell: (r) => (r.out ? utcToZoned(r.out).time : <Badge variant="warning">{t("flags.missing_out")}</Badge>),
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
            <a href={exportHref(false)} download className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Download aria-hidden="true" />
              {t("exportSummary")}
            </a>
            <a href={exportHref(true)} download className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Download aria-hidden="true" />
              {t("exportDetail")}
            </a>
          </>
        }
      />
      <div className="grid gap-6 p-6">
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
              <Link href={href(month)} className={buttonVariants({ variant: "outline", size: "sm" })}>
                {t("records.all")}
              </Link>
            ) : null}
          </div>
          <DataTable
            caption={t("records.caption")}
            columns={recordColumns}
            rows={rows}
            getRowKey={(r) => r.inId}
            empty={<EmptyState title={t("records.empty")} />}
          />
        </Card>
      </div>
    </>
  );
}
