"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import {
  elapsedSeconds,
  formatHms,
  remainingMinutes,
  shiftProgress,
  splitMinutes,
  startsInMinutes,
} from "@/lib/shift-progress";
import { cn } from "@/lib/utils";

type Props = {
  /** Server time at render, so the first client render matches the server's. */
  nowIso: string;
  startsAt: string;
  endsAt: string;
  /** Effective time of the open check-in at this site, or null before check-in. */
  checkedInAt: string | null;
  /** "09:02" in the company time zone, for screen readers. */
  checkedInLabel: string | null;
  tasksDone: number;
  tasksTotal: number;
};

export function ShiftLive({ nowIso, startsAt, endsAt, checkedInAt, checkedInLabel, tasksDone, tasksTotal }: Props) {
  const t = useTranslations("worker.today");
  const live = checkedInAt !== null;
  const [now, setNow] = useState(() => Date.parse(nowIso));

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), live ? 1000 : 30_000);
    return () => clearInterval(id);
  }, [live]);

  if (!live) {
    const mins = startsInMinutes(Date.parse(startsAt), now);
    const parts = mins === null ? null : splitMinutes(mins);
    return (
      <p className="bg-muted text-muted-foreground inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium">
        {parts ? (parts.h > 0 ? t("startsInHm", parts) : t("startsInM", { m: parts.m })) : t("notStarted")}
      </p>
    );
  }

  const start = Date.parse(startsAt);
  const end = Date.parse(endsAt);
  const ratio = shiftProgress(start, end, now);
  const { left, over } = remainingMinutes(end, now);
  const timeText =
    over > 0
      ? t("over", splitMinutes(over))
      : (() => {
          const p = splitMinutes(left);
          return p.h > 0 ? t("leftHm", p) : t("leftM", { m: p.m });
        })();
  const percent = Math.round(ratio * 100);

  return (
    <div className="flex flex-col gap-3">
      <p className="sr-only">{t("hereSince", { time: checkedInLabel ?? "" })}</p>
      <p aria-hidden="true" className="text-5xl font-semibold tabular-nums">
        {formatHms(elapsedSeconds(Date.parse(checkedInAt), now))}
      </p>
      <div
        role="progressbar"
        aria-label={t("shiftProgress")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="bg-muted h-2 w-full overflow-hidden rounded-full"
      >
        <div
          className={cn("h-full rounded-full", over > 0 ? "bg-destructive" : "bg-primary")}
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="text-muted-foreground text-sm font-medium tabular-nums">
        {timeText}
        {tasksTotal > 0 ? ` · ${t("tasks", { done: tasksDone, total: tasksTotal })}` : ""}
      </p>
    </div>
  );
}
