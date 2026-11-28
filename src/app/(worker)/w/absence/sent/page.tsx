import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { requireWorker } from "@/server/worker-session";

// Separate page: after the absence the shift is no longer the worker's, so the form page can't re-render it.
export default async function AbsenceSentPage() {
  await requireWorker();
  const t = await getTranslations("worker.absence");
  return (
    <main className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-md flex-col items-center justify-center gap-6 p-4 text-center">
      <CheckCircle2 aria-hidden className="text-primary size-20" />
      <p className="text-xl font-semibold">{t("sent")}</p>
      <Button asChild size="touch" className="w-full">
        <Link href="/w">{t("back")}</Link>
      </Button>
    </main>
  );
}
