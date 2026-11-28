import { QrCode } from "lucide-react";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { ScanConfirm } from "@/components/worker/scan-confirm";
import { getErrorMessage } from "@/lib/error-messages";
import { openCheckIn, siteByQrToken } from "@/server/repo/worker-app";
import { getWorker } from "@/server/worker-session";

function FullError({ text, sub }: { text: string; sub?: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 p-6 text-center">
      <QrCode className="text-muted-foreground size-24" aria-hidden />
      <h1 className="text-2xl font-semibold">{text}</h1>
      {sub ? <p className="text-muted-foreground text-lg">{sub}</p> : null}
    </main>
  );
}

export default async function ScanPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const t = await getTranslations("worker.scan");
  const errorMessage = await getErrorMessage();
  const worker = await getWorker();
  if (!worker) redirect("/w/no-access");

  const site = await siteByQrToken(token);
  if (!site || site.companyId !== worker.companyId) return <FullError text={t("invalidQr")} />;

  const open = await openCheckIn(worker.companyId, worker.workerId);
  if (open && open.siteId !== site.id) {
    return <FullError text={site.name} sub={errorMessage("checked_in_elsewhere")} />;
  }

  return <ScanConfirm token={token} siteName={site.name} mode={open ? "out" : "in"} />;
}
