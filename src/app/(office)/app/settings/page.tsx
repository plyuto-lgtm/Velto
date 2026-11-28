import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/app-shell/page-header";
import { MessageList } from "@/components/messages/message-list";
import { SettingsForm } from "@/components/settings/settings-form";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { listMessages } from "@/server/repo/messages";
import { getSettings } from "@/server/repo/settings";
import { listWorkers } from "@/server/repo/workers";
import { requireOwner } from "@/server/session";

export default async function SettingsPage() {
  const { companyId } = await requireOwner();
  const t = await getTranslations("settings");
  const [settings, messages, workers] = await Promise.all([
    getSettings(companyId),
    listMessages(companyId, { limit: 50 }),
    listWorkers(companyId),
  ]);
  const workerNames = Object.fromEntries(workers.map((w) => [w.id, w.name]));

  return (
    <>
      <PageHeader title={t("title")} />
      <div className="grid max-w-3xl gap-4 px-6 py-6">
        <Card className="gap-4 p-6">
          <CardTitle>{t("company.title")}</CardTitle>
          <SettingsForm settings={settings} />
        </Card>
        <Card className="flex-row items-center justify-between gap-4 p-6">
          <div className="min-w-0">
            <CardTitle>{t("initial.title")}</CardTitle>
            <CardDescription>{t("initial.description")}</CardDescription>
          </div>
          <Link href="/app/setup" className={buttonVariants({ variant: "outline", size: "sm" })}>
            {t("initial.open")}
          </Link>
        </Card>
        <Card className="gap-3 p-6">
          <CardTitle>{t("messages.title")}</CardTitle>
          <CardDescription>{t("messages.description")}</CardDescription>
          <MessageList messages={messages} workerNames={workerNames} />
        </Card>
      </div>
    </>
  );
}
