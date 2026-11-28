import Link from "next/link";
import { MapPin, Plus, Upload } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/app-shell/page-header";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { EmptyState } from "@/components/empty-state";
import { SiteFormSheet } from "@/components/sites/site-form-sheet";
import { Button, buttonVariants } from "@/components/ui/button";
import { listClients, listSites, type SiteRow } from "@/server/repo/sites";
import { requireOwner } from "@/server/session";

export default async function SitesPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { companyId } = await requireOwner();
  const { new: openNew } = await searchParams;
  const [t, format] = await Promise.all([getTranslations("sites.list"), getFormatter()]);
  const [sites, clients] = await Promise.all([listSites(companyId), listClients(companyId)]);

  const columns: Array<DataTableColumn<SiteRow>> = [
    {
      key: "name",
      header: t("columns.name"),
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
    { key: "client", header: t("columns.client"), cell: (site) => site.clientName },
    {
      key: "hours",
      header: t("columns.hours"),
      align: "right",
      cell: (site) => t("hoursValue", { hours: format.number(site.contractHoursMonth, { maximumFractionDigits: 1 }) }),
    },
    { key: "tasks", header: t("columns.tasks"), align: "right", cell: (site) => site.checklistCount },
  ];

  const newSiteButton = (
    <Button size="sm">
      <Plus aria-hidden="true" />
      {t("newSite")}
    </Button>
  );

  const importLink = (
    <Link href="/app/setup?step=locais" className={buttonVariants({ variant: "outline", size: "sm" })}>
      <Upload aria-hidden="true" />
      {t("import")}
    </Link>
  );

  return (
    <>
      <PageHeader
        title={t("title")}
        actions={
          <>
            {importLink}
            <SiteFormSheet key={openNew} clients={clients} trigger={newSiteButton} defaultOpen={openNew === "1"} />
          </>
        }
      />
      <div className="px-6 py-4">
        <DataTable
          caption={t("title")}
          columns={columns}
          rows={sites}
          getRowKey={(site) => site.id}
          empty={
            <EmptyState
              icon={MapPin}
              title={t("emptyTitle")}
              description={t("emptyDescription")}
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
