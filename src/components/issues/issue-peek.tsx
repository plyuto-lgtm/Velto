import { getFormatter, getTranslations } from "next-intl/server";
import Link from "next/link";
import { ChevronDown, ChevronUp, X } from "lucide-react";

import { IssueStatusButton } from "@/components/issues/issue-status-button";
import { afterRemoval, issuesHref, neighbours } from "@/components/issues/peek";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type PeekIssue = {
  id: string;
  text: string;
  status: "open" | "resolved";
  photoId: string | null;
  createdAt: string;
  siteId: string;
  workerId: string;
  siteName: string | null;
  workerName: string | null;
};

const iconBtn = cn(buttonVariants({ variant: "ghost", size: "icon" }), "size-8");

export async function IssuePeek({
  issue,
  ids,
  status,
}: {
  issue: PeekIssue;
  ids: string[];
  status: "open" | "resolved";
}) {
  const t = await getTranslations("issues");
  const format = await getFormatter();
  const { prev, next } = neighbours(ids, issue.id);
  const after = afterRemoval(ids, issue.id);

  return (
    <aside aria-label={t("detail")} className="flex min-h-0 flex-1 flex-col">
      <div className="border-border flex items-center justify-between gap-2 border-b px-4 py-2">
        <Link href={issuesHref(status)} aria-label={t("close")} className={iconBtn}>
          <X aria-hidden="true" />
        </Link>
        <div className="flex items-center gap-1">
          {prev ? (
            <Link href={issuesHref(status, prev)} replace scroll={false} aria-label={t("previous")} className={iconBtn}>
              <ChevronUp aria-hidden="true" />
            </Link>
          ) : (
            <span aria-hidden="true" className={cn(iconBtn, "pointer-events-none opacity-40")}>
              <ChevronUp />
            </span>
          )}
          {next ? (
            <Link href={issuesHref(status, next)} replace scroll={false} aria-label={t("next")} className={iconBtn}>
              <ChevronDown aria-hidden="true" />
            </Link>
          ) : (
            <span aria-hidden="true" className={cn(iconBtn, "pointer-events-none opacity-40")}>
              <ChevronDown />
            </span>
          )}
        </div>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {issue.photoId ? (
          <a
            href={`/app/photos/${issue.photoId}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("openPhoto")}
            className="focus-visible:ring-ring/50 block rounded-lg outline-none focus-visible:ring-[3px]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/app/photos/${issue.photoId}`}
              alt={t("photoAlt")}
              className="border-border max-h-80 w-full rounded-lg border object-cover"
            />
          </a>
        ) : null}
        <p className="text-sm whitespace-pre-wrap">{issue.text}</p>
        <dl className="grid grid-cols-[5rem_1fr] gap-x-3 gap-y-2 text-[13px]">
          <dt className="text-muted-foreground">{t("site")}</dt>
          <dd>
            {issue.siteName ? (
              <Link href={`/app/sites/${issue.siteId}`} className="underline-offset-4 hover:underline">
                {issue.siteName}
              </Link>
            ) : (
              t("siteRemoved")
            )}
          </dd>
          <dt className="text-muted-foreground">{t("worker")}</dt>
          <dd>
            {issue.workerName ? (
              <Link href={`/app/workers/${issue.workerId}`} className="underline-offset-4 hover:underline">
                {issue.workerName}
              </Link>
            ) : (
              t("workerRemoved")
            )}
          </dd>
          <dt className="text-muted-foreground">{t("reported")}</dt>
          <dd>
            <time dateTime={issue.createdAt} className="tabular-nums">
              {format.dateTime(new Date(issue.createdAt), { dateStyle: "medium", timeStyle: "short" })}
            </time>
          </dd>
        </dl>
      </div>
      <div className="border-border border-t p-4">
        <IssueStatusButton issueId={issue.id} status={issue.status} nextHref={issuesHref(status, after)} />
      </div>
    </aside>
  );
}
