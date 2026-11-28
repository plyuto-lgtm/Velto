import Link from "next/link";
import { notFound } from "next/navigation";
import { QrCode } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/app-shell/page-header";
import { AccessNotes } from "@/components/sites/access-notes";
import { ArchiveSiteButton } from "@/components/sites/archive-site-button";
import { ChecklistEditor } from "@/components/sites/checklist-editor";
import { SiteFormSheet } from "@/components/sites/site-form-sheet";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getSite, listChecklist, listClients } from "@/server/repo/sites";
import { requireOwner } from "@/server/session";

export default async function SitePage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const t = await getTranslations("sites.detail");
  const { companyId } = await requireOwner();
  const site = await getSite(companyId, siteId);
  if (!site) notFound();
  const [clients, items] = await Promise.all([listClients(companyId), listChecklist(companyId, siteId)]);

  return (
    <>
      <PageHeader
        title={site.name}
        description={`${site.clientName} · ${site.address}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href={`/app/sites/${site.id}/poster`}>
                <QrCode aria-hidden />
                {t("poster")}
              </Link>
            </Button>
            <SiteFormSheet clients={clients} site={site} trigger={<Button variant="outline">{t("edit")}</Button>} />
            <ArchiveSiteButton siteId={site.id} />
          </>
        }
      />
      <div className="mx-auto grid max-w-5xl gap-6 px-6 py-6 lg:grid-cols-3">
        <Card className="gap-3 p-4 lg:col-span-1">
          <dl className="grid gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground text-xs">{t("client")}</dt>
              <dd>{site.clientName}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">{t("address")}</dt>
              <dd>{site.address}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">{t("contractHours")}</dt>
              <dd className="tabular-nums">{site.contractHoursMonth} h</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">{t("accessNotes")}</dt>
              <dd>
                <AccessNotes notes={site.accessNotes} />
              </dd>
            </div>
          </dl>
        </Card>
        <div className="lg:col-span-2">
          <ChecklistEditor siteId={site.id} items={items} />
        </div>
      </div>
    </>
  );
}
