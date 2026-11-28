import { notFound } from "next/navigation";
import { Camera, Link2, ScanLine } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/app-shell/page-header";
import { PrintButton, RotateQrButton } from "@/components/sites/poster-actions";
import { qrSvg } from "@/lib/qr";
import { siteCheckInUrl } from "@/lib/site-url";
import { getSite } from "@/server/repo/sites";
import { requireOwner } from "@/server/session";

export default async function SitePosterPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const { companyId } = await requireOwner();
  const site = await getSite(companyId, siteId);
  if (!site) notFound();

  const t = await getTranslations("sites.poster");
  const svg = await qrSvg(siteCheckInUrl(site.qrToken));
  const steps = [
    { icon: Camera, label: t("steps.camera") },
    { icon: ScanLine, label: t("steps.point") },
    { icon: Link2, label: t("steps.tap") },
  ];

  return (
    <>
      <style>{"@page { size: A4; margin: 12mm; }"}</style>
      <PageHeader
        title={t("title")}
        description={site.name}
        actions={
          <>
            <RotateQrButton siteId={site.id} />
            <PrintButton />
          </>
        }
      />
      <div className="p-6 print:p-0">
        <div className="bg-background border-border mx-auto flex aspect-[210/297] w-full max-w-md flex-col items-center justify-between gap-4 border p-8 print:aspect-auto print:h-[273mm] print:max-w-none print:border-0 print:p-0">
          <div className="text-center">
            <h2 className="text-4xl font-bold print:text-6xl">{t("heading")}</h2>
            <p className="text-muted-foreground mt-2 text-lg print:text-3xl">{site.name}</p>
          </div>
          <div
            role="img"
            aria-label={t("qrLabel")}
            className="w-[70%] [&_svg]:h-auto [&_svg]:w-full"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
          <ol className="grid w-full grid-cols-3 gap-2 text-center">
            {steps.map(({ icon: Icon, label }, i) => (
              <li key={label} className="flex flex-col items-center gap-2">
                <span className="bg-primary text-primary-foreground flex size-12 items-center justify-center rounded-full print:size-20">
                  <Icon className="size-6 print:size-10" aria-hidden />
                </span>
                <span className="text-sm font-medium print:text-2xl">
                  {i + 1}. {label}
                </span>
              </li>
            ))}
          </ol>
          <p className="text-muted-foreground text-xs print:text-base">Velto</p>
        </div>
      </div>
    </>
  );
}
