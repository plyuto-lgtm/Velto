import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { CheckCircle2, TriangleAlert } from "lucide-react";

import { PageHeader } from "@/components/app-shell/page-header";
import { EmptyState } from "@/components/empty-state";
import { IssuePeek, type PeekIssue } from "@/components/issues/issue-peek";
import { IssueRow } from "@/components/issues/issue-row";
import { PeekKeys } from "@/components/issues/peek-keys";
import { cn } from "@/lib/utils";
import { listIssues } from "@/server/repo/worker-app";
import { listSites } from "@/server/repo/sites";
import { listWorkers } from "@/server/repo/workers";
import { requireOwner } from "@/server/session";

export default async function IssuesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; issue?: string }>;
}) {
  const { status: raw, issue: issueParam } = await searchParams;
  const status = raw === "resolved" ? "resolved" : "open";
  const { companyId } = await requireOwner();
  const t = await getTranslations("issues");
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
  const shown: PeekIssue[] = issues
    .filter((i) => i.status === status)
    .map((i) => ({
      id: i.id,
      text: i.text,
      status: i.status,
      photoId: i.photoId ?? null,
      createdAt: i.createdAt,
      siteId: i.siteId,
      workerId: i.workerId,
      siteName: siteName.get(i.siteId) ?? null,
      workerName: workerName.get(i.workerId) ?? null,
    }));
  const ids = shown.map((i) => i.id);
  // Below lg the panel only shows when an issue is explicitly chosen; on lg the first one is the default.
  const chosen = shown.find((i) => i.id === issueParam) ?? null;
  const selected = chosen ?? shown[0] ?? null;
  const tabs = [
    { key: "open", label: t("open"), href: "/app/issues" },
    { key: "resolved", label: t("resolved"), href: "/app/issues?status=resolved" },
  ] as const;

  return (
    <>
      <PageHeader title={t("title")} />
      <PeekKeys ids={ids} selectedId={selected?.id ?? null} status={status} />
      <div className="lg:flex lg:items-start">
        <div className={cn("grid min-w-0 flex-1 gap-4 px-6 py-6", chosen && "max-lg:hidden")}>
          <nav aria-label={t("statusNav")} className="border-border flex gap-1 border-b">
            {tabs.map((tab) => (
              <Link
                key={tab.key}
                href={tab.href}
                aria-current={status === tab.key ? "page" : undefined}
                className={cn(
                  "focus-visible:ring-ring/50 -mb-px rounded-t-md border-b-2 px-3 py-2 text-sm font-medium outline-none focus-visible:ring-[3px]",
                  status === tab.key
                    ? "border-primary text-foreground"
                    : "text-muted-foreground hover:text-foreground border-transparent",
                )}
              >
                {tab.label} <span className="tabular-nums">({counts[tab.key]})</span>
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
            <ul className="-mx-2 grid gap-0.5">
              {shown.map((i) => (
                <li key={i.id}>
                  <IssueRow issue={i} status={status} selected={i.id === selected?.id} />
                </li>
              ))}
            </ul>
          )}
        </div>
        {selected ? (
          <div
            className={cn(
              "border-border bg-background flex-col lg:sticky lg:top-[57px] lg:flex lg:h-[calc(100dvh-57px)] lg:w-[420px] lg:shrink-0 lg:border-l",
              chosen ? "flex" : "hidden",
            )}
          >
            <IssuePeek issue={selected} ids={ids} status={status} />
          </div>
        ) : null}
      </div>
    </>
  );
}
