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
  const [settings, messages, workers] = await Promise.all([
    getSettings(companyId),
    listMessages(companyId, { limit: 50 }),
    listWorkers(companyId),
  ]);
  const workerNames = Object.fromEntries(workers.map((w) => [w.id, w.name]));

  return (
    <>
      <PageHeader title="Definições" /* i18n */ />
      <div className="grid max-w-3xl gap-4 px-6 py-6">
        <Card className="gap-4 p-6">
          <CardTitle>Empresa e mensagens {/* i18n */}</CardTitle>
          <SettingsForm settings={settings} />
        </Card>
        <Card className="flex-row items-center justify-between gap-4 p-6">
          <div className="min-w-0">
            <CardTitle>Configuração inicial {/* i18n */}</CardTitle>
            <CardDescription>Importe locais, trabalhadores e horário a partir do Excel. {/* i18n */}</CardDescription>
          </div>
          <Link href="/app/setup" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Abrir assistente {/* i18n */}
          </Link>
        </Card>
        <Card className="gap-3 p-6">
          <CardTitle>Mensagens enviadas {/* i18n */}</CardTitle>
          <CardDescription>
            Envio real por WhatsApp/SMS fica ativo quando as contas estiverem ligadas. Até lá as mensagens ficam
            registadas aqui. {/* i18n */}
          </CardDescription>
          <MessageList messages={messages} workerNames={workerNames} />
        </Card>
      </div>
    </>
  );
}
