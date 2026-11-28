import Link from "next/link";
import { CheckCircle2, TriangleAlert } from "lucide-react";

import { PageHeader } from "@/components/app-shell/page-header";
import { EmptyState } from "@/components/empty-state";
import { IssueStatusButton } from "@/components/issues/issue-status-button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { listIssues } from "@/server/repo/worker-app";
import { listSites } from "@/server/repo/sites";
import { listWorkers } from "@/server/repo/workers";
import { requireOwner } from "@/server/session";

const fmt = new Intl.DateTimeFormat("pt-PT", { timeZone: "Europe/Lisbon", dateStyle: "medium", timeStyle: "short" });

export default async function IssuesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status: raw } = await searchParams;
  const status = raw === "resolved" ? "resolved" : "open";
  const { companyId } = await requireOwner();
  const [issues, sites, workers] = await Promise.all([
    listIssues(companyId),
    listSites(companyId),
    listWorkers(companyId),
  ]);
  const siteName = new Map(sites.map((s) => [s.id, s.name]));
  const workerName = new Map(workers.map((w) => [w.id, w.name]));
  const counts = {
    open: issues.filter((i) => i.status === "open").length,
    resolved: issues.filter((i) => i.status === "resolved").length,
  };
  const shown = issues.filter((i) => i.status === status);
  const tabs = [
    { key: "open", label: "Abertas", href: "/app/issues" }, // i18n
    { key: "resolved", label: "Resolvidas", href: "/app/issues?status=resolved" }, // i18n
  ] as const;

  return (
    <>
      <PageHeader title="Ocorrências" /* i18n */ />
      <div className="grid max-w-4xl gap-4 px-6 py-6">
        <nav aria-label="Estado" /* i18n */ className="border-border flex gap-1 border-b">
          {tabs.map((t) => (
            <Link
              key={t.key}
              href={t.href}
              aria-current={status === t.key ? "page" : undefined}
              className={cn(
                "focus-visible:ring-ring/50 -mb-px rounded-t-md border-b-2 px-3 py-2 text-sm font-medium outline-none focus-visible:ring-[3px]",
                status === t.key
                  ? "border-primary text-foreground"
                  : "text-muted-foreground hover:text-foreground border-transparent",
              )}
            >
              {t.label} <span className="tabular-nums">({counts[t.key]})</span>
            </Link>
          ))}
        </nav>
        {shown.length === 0 ? (
          status === "open" ? (
            <EmptyState
              icon={CheckCircle2}
              title="Sem ocorrências abertas" // i18n
              description="Problemas reportados pelos trabalhadores, com foto, aparecem aqui." // i18n
            />
          ) : (
            <EmptyState icon={TriangleAlert} title="Sem ocorrências resolvidas" /* i18n */ />
          )
        ) : (
          <ul className="grid gap-2">
            {shown.map((i) => (
              <li key={i.id}>
                <Card className="flex-row items-start gap-3 p-3">
                  {i.photoId ? (
                    <a
                      href={`/app/photos/${i.photoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Abrir foto" /* i18n */
                      className="focus-visible:ring-ring/50 shrink-0 rounded-md outline-none focus-visible:ring-[3px]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/app/photos/${i.photoId}`}
                        alt="Foto da ocorrência" // i18n
                        width={64}
                        height={64}
                        className="border-border size-16 rounded-md border object-cover"
                      />
                    </a>
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{i.text}</p>
                    <p className="text-muted-foreground mt-1 text-xs">
                      <Link
                        href={`/app/sites/${i.siteId}`}
                        className="text-foreground underline-offset-2 hover:underline"
                      >
                        {siteName.get(i.siteId) ?? "Local removido"} {/* i18n */}
                      </Link>
                      {" · "}
                      {workerName.get(i.workerId) ?? "Trabalhador removido"} {/* i18n */}
                      {" · "}
                      <time dateTime={i.createdAt} className="tabular-nums">
                        {fmt.format(new Date(i.createdAt))}
                      </time>
                    </p>
                  </div>
                  <IssueStatusButton issueId={i.id} status={i.status} />
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
