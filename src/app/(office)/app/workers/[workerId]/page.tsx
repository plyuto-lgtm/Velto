import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/app-shell/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MessageList } from "@/components/messages/message-list";
import { messageChannelKey } from "@/components/messages/labels";
import { absenceActorKey } from "@/components/cover/labels";
import { InviteBadge } from "@/components/workers/invite-badge";
import { formatPhone, weekdayKey, weekdayNames } from "@/components/workers/weekdays";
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
  const [t, tMessages, tCover, format] = await Promise.all([
    getTranslations("workers"),
    getTranslations("messages"),
    getTranslations("cover"),
    getFormatter(),
  ]);
  const { companyId } = await requireOwner();
  const worker = await getWorker(companyId, workerId);
  if (!worker) notFound();

  const [seen, messages, absences] = await Promise.all([
    lastSeen(companyId, workerId),
    listMessages(companyId, { workerId, limit: 20 }),
    listAbsences(companyId, { workerId }),
  ]);
  const shiftDate = (id: string) => store().shifts.find((x) => x.id === id && x.companyId === companyId)?.date;
  const days = weekdayNames(worker.availability, (d) => t(`weekdays.long.${weekdayKey(d)}`));
  const rows: Array<[string, React.ReactNode]> = [
    [
      t("detail.phone"),
      <span key="p" className="tabular-nums">
        {formatPhone(worker.phone)}
      </span>,
    ],
    [t("detail.channel"), tMessages(`channel.${messageChannelKey[worker.channel]}`)],
    [t("detail.urgentOffers"), worker.replacementOptIn ? t("detail.yes") : t("detail.no")],
    [t("detail.language"), worker.language === "en" ? t("language.en") : t("language.ptPT")],
    [
      t("detail.hoursWeek"),
      <span key="h" className="tabular-nums">
        {worker.contractHoursWeek}
      </span>,
    ],
    [t("detail.availability"), days.length > 0 ? days.join(", ") : t("list.noDays")],
    [t("detail.invite"), <InviteBadge key="i" status={worker.inviteStatus} />],
    [
      t("detail.lastSeen"),
      seen ? (
        <span key="s" className="tabular-nums">
          {format.dateTime(new Date(seen), { timeZone: "Europe/Lisbon", dateStyle: "medium", timeStyle: "short" })}
        </span>
      ) : (
        t("detail.never")
      ),
    ],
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
                  {t("detail.edit")}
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
          <h2 className="mb-3 text-sm font-medium">{t("detail.absences")}</h2>
          {absences.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t("detail.noAbsences")}</p>
          ) : (
            <ul className="divide-border divide-y text-sm">
              {absences.map((a) => {
                const d = shiftDate(a.shiftId) ?? a.createdAt.slice(0, 10);
                const actorKey = absenceActorKey(a.actor);
                return (
                  <li key={a.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-1.5">
                    <span className="tabular-nums">
                      {format.dateTime(new Date(`${d}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" })}
                    </span>
                    <span className="font-medium">{tCover(`absenceReason.${a.reason}`)}</span>
                    {a.note ? <span className="text-muted-foreground">{a.note}</span> : null}
                    <span className="text-muted-foreground ml-auto text-xs">
                      {actorKey ? tCover(`actor.${actorKey}`) : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="mb-3 text-sm font-medium">{t("detail.messages")}</h2>
          <MessageList messages={messages} />
        </Card>
      </div>
    </>
  );
}
