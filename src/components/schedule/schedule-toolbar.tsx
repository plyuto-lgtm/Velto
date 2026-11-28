"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { AlertTriangle, Check, Circle, Copy, Send } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { copyPreviousWeekAction, publishWeekAction } from "@/server/actions/schedule";
import type { ScheduleView } from "@/server/schedule-view";

import { scheduleCounts } from "./aggregates";
import { warningText, type WarningT } from "./warning-text";

export function ScheduleToolbar({ view }: { view: ScheduleView }) {
  const t = useTranslations("schedule");
  const format = useFormatter();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);

  const unpublished = view.shifts.filter(
    (s) => s.publishedAt === null || (view.publishedAt !== null && s.updatedAt > s.publishedAt),
  );
  const recipients = new Set<string>();
  for (const s of [...unpublished, ...view.cancelledUnpublished]) if (s.workerId) recipients.add(s.workerId);

  // warningText is a plain function (unit-tested without next-intl), so it takes an untyped translate callback.
  const tWarn: WarningT = (key, values) => t(key as never, values as never);
  const ctx = { workers: view.workers, sites: view.sites, shifts: view.shifts };
  const counts = scheduleCounts(view.shifts, view.warnings);
  // Uncovered shifts have their own badge; the menu lists the other warnings.
  const warningLines = view.warnings
    .filter((w) => w.kind !== "uncovered")
    .map((w) => warningText(w, ctx, tWarn, (n) => format.number(n, { maximumFractionDigits: 1 })));
  const nWarnings = view.warnings.length;
  const nOther = counts.warnings;

  function copyWeek() {
    startTransition(async () => {
      const res = await copyPreviousWeekAction(view.weekStart);
      if (res.ok) {
        toast.success(t("toolbar.copied", { count: res.copied ?? 0 }));
        router.refresh();
      } else {
        toast.error(t("toolbar.copyFailed"));
      }
    });
  }

  function publish() {
    startTransition(async () => {
      const res = await publishWeekAction(view.weekStart);
      setConfirming(false);
      if (res.ok) {
        const n = res.messaged ?? 0;
        toast.success(n === 0 ? t("toolbar.published") : t("toolbar.publishedNotified", { count: n }));
        router.refresh();
      } else {
        toast.error(t("toolbar.publishFailed"));
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3 pb-4">
      <div className="flex items-center gap-3 text-sm">
        {view.unpublishedCount > 0 ? (
          <span className="text-warning-foreground flex items-center gap-1.5 font-medium">
            <Circle aria-hidden className="fill-warning text-warning size-2" />
            {t("toolbar.unpublished", { count: view.unpublishedCount })}
          </span>
        ) : view.publishedAt ? (
          <span className="text-muted-foreground flex items-center gap-1.5">
            <Check aria-hidden className="size-4" />
            {t("toolbar.publishedAt", {
              time: format.dateTime(new Date(view.publishedAt), {
                timeZone: "Europe/Lisbon",
                day: "2-digit",
                month: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              }),
            })}
          </span>
        ) : (
          <span className="text-muted-foreground">{t("toolbar.draft")}</span>
        )}

        {counts.uncovered > 0 && (
          <Badge variant="outline" className="bg-warning/15 border-warning/40">
            {t("toolbar.uncovered", { count: counts.uncovered })}
          </Badge>
        )}

        {nOther > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive border-destructive h-6 rounded-full border px-2"
              >
                <AlertTriangle aria-hidden />
                {t("toolbar.warnings", { count: nOther })}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-w-sm">
              {warningLines.map((line, i) => (
                <DropdownMenuItem key={i} className="whitespace-normal">
                  {line}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={copyWeek} disabled={pending}>
          <Copy aria-hidden />
          {t("toolbar.copyWeek")}
        </Button>
        {confirming ? (
          <>
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)} disabled={pending}>
              {t("toolbar.cancel")}
            </Button>
            <Button size="sm" onClick={publish} disabled={pending}>
              <Send aria-hidden />
              {nWarnings > 0
                ? t("toolbar.confirmPublishWarnings", { recipients: recipients.size, warnings: nWarnings })
                : t("toolbar.confirmPublish", { recipients: recipients.size })}
            </Button>
          </>
        ) : (
          <Button size="sm" onClick={() => setConfirming(true)} disabled={view.unpublishedCount === 0 || pending}>
            <Send aria-hidden />
            {t("toolbar.publish")}
          </Button>
        )}
      </div>
    </div>
  );
}
