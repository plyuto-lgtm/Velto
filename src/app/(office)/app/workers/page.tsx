import Link from "next/link";
import { Plus, Upload, Users } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/app-shell/page-header";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { EmptyState } from "@/components/empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { InviteBadge } from "@/components/workers/invite-badge";
import { formatPhone, weekdayKey, WEEKDAYS, weekdayNames } from "@/components/workers/weekdays";
import { WorkerFormSheet } from "@/components/workers/worker-form-sheet";
import { listWorkers } from "@/server/repo/workers";
import { requireOwner } from "@/server/session";
import type { Worker } from "@/server/types";
import { cn } from "@/lib/utils";

export default async function WorkersPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { companyId } = await requireOwner();
  const { new: openNew } = await searchParams;
  const t = await getTranslations("workers");
  const workers = await listWorkers(companyId);

  const columns: Array<DataTableColumn<Worker>> = [
    {
      key: "name",
      header: t("list.columns.name"),
      cell: (w) => (
        <Link href={`/app/workers/${w.id}`} className="font-medium hover:underline">
          {w.name}
        </Link>
      ),
    },
    {
      key: "phone",
      header: t("list.columns.phone"),
      cell: (w) => <span className="tabular-nums">{formatPhone(w.phone)}</span>,
    },
    {
      key: "language",
      header: t("list.columns.language"),
      cell: (w) => (w.language === "en" ? t("language.en") : t("language.ptPT")),
    },
    { key: "hours", header: t("list.columns.hoursWeek"), align: "right", cell: (w) => w.contractHoursWeek },
    {
      key: "availability",
      header: t("list.columns.availability"),
      cell: (w) => (
        <span className="inline-flex gap-1.5 font-mono text-xs">
          {WEEKDAYS.map((d) => {
            const on = w.availability.includes(d);
            return (
              <span
                key={d}
                aria-hidden="true"
                className={cn(on ? "text-foreground font-bold" : "text-muted-foreground/60 font-normal")}
              >
                {t(`weekdays.letter.${weekdayKey(d)}`)}
              </span>
            );
          })}
          <span className="sr-only">
            {w.availability.length > 0
              ? weekdayNames(w.availability, (d) => t(`weekdays.long.${weekdayKey(d)}`)).join(", ")
              : t("list.noDays")}
          </span>
        </span>
      ),
    },
    { key: "invite", header: t("list.columns.invite"), cell: (w) => <InviteBadge status={w.inviteStatus} /> },
  ];
  const addButton = (
    <Button>
      <Plus aria-hidden="true" />
      {t("list.newWorker")}
    </Button>
  );
  const importLink = (
    <Link href="/app/setup?step=trabalhadores" className={buttonVariants({ variant: "outline", size: "sm" })}>
      <Upload aria-hidden="true" />
      {t("list.import")}
    </Link>
  );
  return (
    <>
      <PageHeader
        title={t("list.title")}
        actions={
          <>
            {importLink}
            <WorkerFormSheet key={openNew} trigger={addButton} defaultOpen={openNew === "1"} />
          </>
        }
      />
      <div className="px-6 py-4">
        <DataTable
          caption={t("list.title")}
          columns={columns}
          rows={workers}
          getRowKey={(w) => w.id}
          empty={
            <EmptyState
              icon={Users}
              title={t("list.emptyTitle")}
              description={t("list.emptyDescription")}
              action={importLink}
            />
          }
        />
      </div>
    </>
  );
}
