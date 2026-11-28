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
import { FLAG_LABEL } from "@/components/time/format";

type Row = TimeRecord & { workerName: string; siteName: string; history: { in: HistoryEntry[]; out: HistoryEntry[] } };

function toHistory(events: ClockEvent[]): HistoryEntry[] {
  return events.map((e) => ({
    time: utcToZoned(e.effectiveTime).time,
    method: e.corrects ? null : e.method === "qr" ? "QR" : "Dono", // i18n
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
      header: "Trabalhador", // i18n
      cell: (r) => (
        <Link
          href={href(month, r.workerId)}
          className="focus-visible:ring-ring/50 rounded-xs font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-[3px]"
        >
          {r.name}
        </Link>
      ),
    },
    { key: "planned", header: "Previstas", align: "right", cell: (r) => formatHours(r.plannedHours) }, // i18n
    { key: "worked", header: "Trabalhadas", align: "right", cell: (r) => formatHours(r.workedHours) }, // i18n
    {
      key: "diff",
      header: "Diferença", // i18n
      align: "right",
      cell: (r) => {
        const d = r.workedHours - r.plannedHours;
        return <span className={Math.abs(d) < 0.05 ? "text-muted-foreground" : undefined}>{formatDiff(d)}</span>;
      },
    },
    { key: "absences", header: "Faltas", align: "right", cell: (r) => r.absences }, // i18n
    {
      key: "review",
      header: "Por rever", // i18n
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
    { key: "date", header: "Data", cell: (r) => r.date.split("-").reverse().join("/") }, // i18n
    { key: "worker", header: "Trabalhador", cell: (r) => r.workerName }, // i18n
    { key: "site", header: "Local", cell: (r) => r.siteName }, // i18n
    { key: "in", header: "Entrada", align: "right", cell: (r) => utcToZoned(r.in).time }, // i18n
    {
      key: "out",
      header: "Saída", // i18n
      align: "right",
      cell: (r) => (r.out ? utcToZoned(r.out).time : <Badge variant="warning">Falta saída</Badge>), // i18n
    },
    { key: "hours", header: "Horas", align: "right", cell: (r) => (r.out ? formatHours(r.roundedHours) : "—") }, // i18n
    {
      key: "planned",
      header: "Previstas", // i18n
      align: "right",
      cell: (r) =>
        r.plannedHours === null ? <span className="text-muted-foreground">—</span> : formatHours(r.plannedHours),
    },
    {
      key: "flags",
      header: "Notas", // i18n
      cell: (r) => (
        <div className="flex flex-wrap gap-1">
          {r.flags
            .filter((f): f is Exclude<RecordFlag, "missing_out"> => f !== "missing_out")
            .map((f) => (
              <Badge key={f} variant={f === "edited" ? "secondary" : "warning"}>
                {FLAG_LABEL[f]}
              </Badge>
            ))}
        </div>
      ),
    },
    {
      key: "actions",
      header: "", // action column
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

  const label = monthLabel(month);
  const filteredName = workerFilter ? workerName(workerFilter) : "";

  return (
    <>
      <PageHeader
        title="Horas e fecho do mês" // i18n
        description={label}
        actions={
          <>
            <Link href={href(shiftMonth(month, -1))} className={navLink} aria-label="Mês anterior" /* i18n */>
              <ChevronLeft aria-hidden="true" />
            </Link>
            <Link href={href(shiftMonth(month, 1))} className={navLink} aria-label="Mês seguinte" /* i18n */>
              <ChevronRight aria-hidden="true" />
            </Link>
            <a href={exportHref(false)} download className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Download aria-hidden="true" />
              Exportar resumo (CSV) {/* i18n */}
            </a>
            <a href={exportHref(true)} download className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Download aria-hidden="true" />
              Exportar detalhe (CSV) {/* i18n */}
            </a>
          </>
        }
      />
      <div className="grid gap-6 p-6">
        <Card className="gap-3 p-4">
          <CardTitle>Resumo do mês {/* i18n */}</CardTitle>
          <DataTable
            caption="Resumo do mês por trabalhador" // i18n
            columns={summaryColumns}
            rows={summary}
            getRowKey={(r) => r.workerId}
            empty={<EmptyState title="Sem trabalhadores neste mês" /* i18n */ />}
          />
        </Card>

        <Card className="gap-3 p-4">
          <div className="flex items-center justify-between gap-3">
            <CardTitle>
              Registos {/* i18n */}
              {filteredName ? <span className="text-muted-foreground font-normal"> · {filteredName}</span> : null}
            </CardTitle>
            {workerFilter ? (
              <Link href={href(month)} className={buttonVariants({ variant: "outline", size: "sm" })}>
                Todos {/* i18n */}
              </Link>
            ) : null}
          </div>
          <DataTable
            caption="Registos de horas do mês" // i18n
            columns={recordColumns}
            rows={rows}
            getRowKey={(r) => r.inId}
            empty={<EmptyState title="Sem registos neste mês" /* i18n */ />}
          />
        </Card>
      </div>
    </>
  );
}
