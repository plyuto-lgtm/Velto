import { getFormatter, getTranslations } from "next-intl/server";
import Link from "next/link";

import { issuesHref } from "@/components/issues/peek";
import type { PeekIssue } from "@/components/issues/issue-peek";
import { cn } from "@/lib/utils";

const WEEK_MS = 7 * 24 * 3600 * 1000;

export async function IssueRow({
  issue,
  status,
  selected,
}: {
  issue: PeekIssue;
  status: "open" | "resolved";
  selected: boolean;
}) {
  const t = await getTranslations("issues");
  const format = await getFormatter();
  const at = new Date(issue.createdAt);
  const now = new Date();
  const when =
    now.getTime() - at.getTime() < WEEK_MS && at.getTime() <= now.getTime()
      ? format.relativeTime(at, now)
      : format.dateTime(at, { day: "numeric", month: "short" });
  return (
    <Link
      href={issuesHref(status, issue.id)}
      replace
      scroll={false}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "focus-visible:ring-ring/50 hover:bg-accent/60 flex items-center gap-3 rounded-lg px-2 py-2 outline-none focus-visible:ring-[3px]",
        selected && "bg-accent",
      )}
    >
      {issue.photoId ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/app/photos/${issue.photoId}`}
          alt=""
          width={40}
          height={40}
          className="border-border size-10 shrink-0 rounded-md border object-cover"
        />
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm">{issue.text}</span>
        <span className="text-muted-foreground block truncate text-xs">
          {issue.siteName ?? t("siteRemoved")} · {issue.workerName ?? t("workerRemoved")} · {when}
        </span>
      </span>
    </Link>
  );
}
