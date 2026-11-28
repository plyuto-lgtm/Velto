import Link from "next/link";
import { MapPin, Plus, Upload } from "lucide-react";

import { PageHeader } from "@/components/app-shell/page-header";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { EmptyState } from "@/components/empty-state";
import { SiteFormSheet } from "@/components/sites/site-form-sheet";
import { Button, buttonVariants } from "@/components/ui/button";
import { listClients, listSites, type SiteRow } from "@/server/repo/sites";
import { requireOwner } from "@/server/session";

const hoursFormat = new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 1 });

const columns: Array<DataTableColumn<SiteRow>> = [
  {
    key: "name",
    header: "Local", // i18n
    cell: (site) => (
      <div className="min-w-0">
        <Link
          href={`/app/sites/${site.id}`}
          className="focus-visible:ring-ring/50 rounded-xs font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-[3px]"
        >
          {site.name}
        </Link>
        <p className="text-muted-foreground truncate text-sm">{site.address}</p>
      </div>
    ),
  },
  { key: "client", header: "Cliente", cell: (site) => site.clientName }, // i18n
  {
    key: "hours",
    header: "Horas/mês", // i18n
    align: "right",
    cell: (site) => `${hoursFormat.format(site.contractHoursMonth)} h`,
  },
  { key: "tasks", header: "Tarefas", align: "right", cell: (site) => site.checklistCount }, // i18n
];

export default async function SitesPage() {
  const { companyId } = await requireOwner();
  const [sites, clients] = await Promise.all([listSites(companyId), listClients(companyId)]);

  const newSiteButton = (
    <Button size="sm">
      <Plus aria-hidden="true" />
      Novo local {/* i18n */}
    </Button>
  );

  const importLink = (
    <Link href="/app/setup?step=locais" className={buttonVariants({ variant: "outline", size: "sm" })}>
      <Upload aria-hidden="true" />
      Importar {/* i18n */}
    </Link>
  );

  return (
    <>
      <PageHeader
        title="Locais" // i18n
        actions={
          <>
            {importLink}
            <SiteFormSheet clients={clients} trigger={newSiteButton} />
          </>
        }
      />
      <div className="px-6 py-4">
        <DataTable
          caption="Locais" // i18n
          columns={columns}
          rows={sites}
          getRowKey={(site) => site.id}
          empty={
            <EmptyState
              icon={MapPin}
              title="Ainda não há locais" // i18n
              description="Cada local tem cliente, morada, horas de contrato e um código QR." // i18n
              action={
                <div className="flex items-center gap-2">
                  <SiteFormSheet clients={clients} trigger={newSiteButton} />
                  {importLink}
                </div>
              }
            />
          }
        />
      </div>
    </>
  );
}
