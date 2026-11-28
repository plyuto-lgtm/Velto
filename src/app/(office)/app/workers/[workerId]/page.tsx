import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";

import { PageHeader } from "@/components/app-shell/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MessageList } from "@/components/messages/message-list";
import { messageChannelLabel } from "@/components/messages/labels";
import { absenceActorLabel, absenceReasonLabel } from "@/components/cover/labels";
import { InviteBadge } from "@/components/workers/invite-badge";
import { formatPhone, weekdayNames } from "@/components/workers/weekdays";
import { InviteLinkPanel, WorkerMenu } from "@/components/workers/worker-actions";
import { WorkerFormSheet } from "@/components/workers/worker-form-sheet";
import { store } from "@/server/mock-store";
import { listAbsences } from "@/server/repo/cover";
import { listMessages } from "@/server/repo/messages";
import { lastSeen } from "@/server/repo/worker-app";
import { getWorker } from "@/server/repo/workers";
import { requireOwner } from "@/server/session";

export default async function WorkerDetailPage({ params }: { params: Promise<{ workerId: string }> }) {
  const { workerId } = await params;
  const { companyId } = await requireOwner();
  const worker = await getWorker(companyId, workerId);
  if (!worker) notFound();

  const [seen, messages, absences] = await Promise.all([
    lastSeen(companyId, workerId),
    listMessages(companyId, { workerId, limit: 20 }),
    listAbsences(companyId, { workerId }),
  ]);
  const shiftDate = (id: string) => store().shifts.find((x) => x.id === id && x.companyId === companyId)?.date;
  const dateFmt = new Intl.DateTimeFormat("pt-PT", { dateStyle: "medium", timeZone: "UTC" });
  const days = weekdayNames(worker.availability);
  const rows: Array<[string, React.ReactNode]> = [
    [
      "Telefone",
      <span key="p" className="tabular-nums">
        {formatPhone(worker.phone)}
      </span>,
    ], // i18n
    ["Canal", messageChannelLabel[worker.channel]], // i18n
    ["Ofertas urgentes", worker.replacementOptIn ? "Sim" : "Não"], // i18n
    ["Língua", worker.language === "en" ? "English" : "Português"], // i18n
    [
      "Horas/semana",
      <span key="h" className="tabular-nums">
        {worker.contractHoursWeek}
      </span>,
    ], // i18n
    ["Disponível", days.length > 0 ? days.join(", ") : "Nenhum dia"], // i18n
    ["Convite", <InviteBadge key="i" status={worker.inviteStatus} />], // i18n
    [
      "Último acesso",
      seen ? (
        <span key="s" className="tabular-nums">
          {new Intl.DateTimeFormat("pt-PT", {
            timeZone: "Europe/Lisbon",
            dateStyle: "medium",
            timeStyle: "short",
          }).format(new Date(seen))}
        </span>
      ) : (
        "Nunca"
      ),
    ], // i18n
  ];

  return (
    <>
      <PageHeader
        title={worker.name}
        description={formatPhone(worker.phone)}
        actions={
          <>
            <InviteLinkPanel workerId={worker.id} />
            <WorkerFormSheet
              worker={worker}
              trigger={
                <Button variant="outline">
                  <Pencil aria-hidden="true" />
                  Editar {/* i18n */}
                </Button>
              }
            />
            <WorkerMenu workerId={worker.id} />
          </>
        }
      />
      <div className="grid max-w-3xl gap-4 px-6 py-6">
        <Card>
          <dl className="grid gap-3 text-sm sm:grid-cols-[10rem_1fr]">
            {rows.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card>
          <h2 className="mb-3 text-sm font-medium">Faltas {/* i18n */}</h2>
          {absences.length === 0 ? (
            <p className="text-muted-foreground text-sm">Sem faltas {/* i18n */}</p>
          ) : (
            <ul className="divide-border divide-y text-sm">
              {absences.map((a) => {
                const d = shiftDate(a.shiftId) ?? a.createdAt.slice(0, 10);
                return (
                  <li key={a.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-1.5">
                    <span className="tabular-nums">{dateFmt.format(new Date(`${d}T00:00:00Z`))}</span>
                    <span className="font-medium">{absenceReasonLabel[a.reason]}</span>
                    {a.note ? <span className="text-muted-foreground">{a.note}</span> : null}
                    <span className="text-muted-foreground ml-auto text-xs">{absenceActorLabel(a.actor)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="mb-3 text-sm font-medium">Mensagens {/* i18n */}</h2>
          <MessageList messages={messages} />
        </Card>
      </div>
    </>
  );
}
