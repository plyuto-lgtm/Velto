import Link from "next/link";
import { Plus, Upload, Users } from "lucide-react";

import { PageHeader } from "@/components/app-shell/page-header";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { EmptyState } from "@/components/empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { InviteBadge } from "@/components/workers/invite-badge";
import { formatPhone, WEEKDAY_LETTERS, WEEKDAY_NAMES, WEEKDAYS } from "@/components/workers/weekdays";
import { WorkerFormSheet } from "@/components/workers/worker-form-sheet";
import { listWorkers } from "@/server/repo/workers";
import { requireOwner } from "@/server/session";
import type { Worker } from "@/server/types";
import { cn } from "@/lib/utils";

const columns: Array<DataTableColumn<Worker>> = [
  {
    key: "name",
    header: "Nome", // i18n
    cell: (w) => (
      <Link href={`/app/workers/${w.id}`} className="font-medium hover:underline">
        {w.name}
      </Link>
    ),
  },
  { key: "phone", header: "Telefone", cell: (w) => <span className="tabular-nums">{formatPhone(w.phone)}</span> }, // i18n
  { key: "language", header: "Língua", cell: (w) => (w.language === "en" ? "English" : "Português") }, // i18n
  { key: "hours", header: "Horas/semana", align: "right", cell: (w) => w.contractHoursWeek }, // i18n
  {
    key: "availability",
    header: "Disponível", // i18n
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
              {WEEKDAY_LETTERS[d]}
            </span>
          );
        })}
        <span className="sr-only">
          {w.availability.length > 0
            ? WEEKDAYS.filter((d) => w.availability.includes(d))
                .map((d) => WEEKDAY_NAMES[d])
                .join(", ")
            : "Nenhum dia"}{" "}
          {/* i18n */}
        </span>
      </span>
    ),
  },
  { key: "invite", header: "Convite", cell: (w) => <InviteBadge status={w.inviteStatus} /> }, // i18n
];

export default async function WorkersPage() {
  const { companyId } = await requireOwner();
  const workers = await listWorkers(companyId);
  const addButton = (
    <Button>
      <Plus aria-hidden="true" />
      Novo trabalhador {/* i18n */}
    </Button>
  );
  const importLink = (
    <Link href="/app/setup?step=trabalhadores" className={buttonVariants({ variant: "outline", size: "sm" })}>
      <Upload aria-hidden="true" />
      Importar {/* i18n */}
    </Link>
  );
  return (
    <>
      <PageHeader
        title="Trabalhadores" // i18n
        actions={
          <>
            {importLink}
            <WorkerFormSheet trigger={addButton} />
          </>
        }
      />
      <div className="px-6 py-4">
        <DataTable
          caption="Trabalhadores" // i18n
          columns={columns}
          rows={workers}
          getRowKey={(w) => w.id}
          empty={
            <EmptyState
              icon={Users}
              title="Ainda não há trabalhadores" // i18n
              description="Adicione nome, telefone e horas de contrato. O convite segue por SMS." // i18n
              action={importLink}
            />
          }
        />
      </div>
    </>
  );
}
