import { Smartphone } from "lucide-react";
import { getTranslations } from "next-intl/server";

export default async function NoAccessPage() {
  const t = await getTranslations("worker.noAccess");
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6 text-center">
      <span className="bg-muted text-muted-foreground flex size-24 items-center justify-center rounded-full">
        <Smartphone className="size-12" aria-hidden="true" />
      </span>
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
    </main>
  );
}
