import { getFormatter, getTranslations } from "next-intl/server";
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

export default async function IssuesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status: raw } = await searchParams;
  const status = raw === "resolved" ? "resolved" : "open";
  const { companyId } = await requireOwner();
  const t = await getTranslations("issues");
  const format = await getFormatter();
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
    { key: "open", label: t("open"), href: "/app/issues" },
    { key: "resolved", label: t("resolved"), href: "/app/issues?status=resolved" },
  ] as const;

  return (
    <>
      <PageHeader title={t("title")} />
      <div className="grid max-w-4xl gap-4 px-6 py-6">
        <nav aria-label={t("statusNav")} className="border-border flex gap-1 border-b">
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
            <EmptyState icon={CheckCircle2} title={t("emptyOpen.title")} description={t("emptyOpen.description")} />
          ) : (
            <EmptyState icon={TriangleAlert} title={t("emptyResolved")} />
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
                      aria-label={t("openPhoto")}
                      className="focus-visible:ring-ring/50 shrink-0 rounded-md outline-none focus-visible:ring-[3px]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/app/photos/${i.photoId}`}
                        alt={t("photoAlt")}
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
                        {siteName.get(i.siteId) ?? t("siteRemoved")}
                      </Link>
                      {" · "}
                      {workerName.get(i.workerId) ?? t("workerRemoved")}
                      {" · "}
                      <time dateTime={i.createdAt} className="tabular-nums">
                        {format.dateTime(new Date(i.createdAt), { dateStyle: "medium", timeStyle: "short" })}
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
