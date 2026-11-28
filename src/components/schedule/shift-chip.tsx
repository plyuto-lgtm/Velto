import { AlertTriangle, Repeat } from "lucide-react";
import { useTranslations } from "next-intl";
import type { DragEventHandler } from "react";

import { cn } from "@/lib/utils";
import type { Shift } from "@/server/types";

/** True when the shift changed since it was last published. Mirrors server `isUnpublished`. */
export function isShiftUnpublished(s: Shift): boolean {
  return s.publishedAt === null || s.updatedAt > s.publishedAt;
}

type ShiftChipProps = {
  shift: Shift;
  /** Second line: worker name (site mode) or site name (worker mode). null = no worker. */
  label: string | null;
  warned: boolean;
  dragging?: boolean;
  onClick: () => void;
  onDragStart: DragEventHandler<HTMLButtonElement>;
  onDragEnd: DragEventHandler<HTMLButtonElement>;
};

export function ShiftChip({ shift, label, warned, dragging, onClick, onDragStart, onDragEnd }: ShiftChipProps) {
  const t = useTranslations("schedule.chip");
  const unpublished = isShiftUnpublished(shift);
  return (
    <button
      type="button"
      draggable
      onClick={onClick}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={cn(
        "bg-card text-card-foreground focus-visible:ring-ring/50 pointer-events-auto relative w-full cursor-grab rounded-md border px-1.5 py-1 text-left text-xs outline-none focus-visible:ring-[3px] active:cursor-grabbing",
        unpublished && "border-dashed",
        label === null && "bg-warning/15",
        warned && "border-destructive",
        dragging && "opacity-40",
      )}
    >
      <span className="flex items-center gap-1">
        <span className="font-medium tabular-nums">
          {shift.start}–{shift.end}
        </span>
        {shift.ruleId ? (
          <>
            <Repeat className="text-muted-foreground size-3" aria-hidden="true" />
            <span className="sr-only">{t("repeated")}</span>
          </>
        ) : null}
        {warned ? (
          <>
            <AlertTriangle className="text-destructive ml-auto size-3" aria-hidden="true" />
            <span className="sr-only">{t("warning")}</span>
          </>
        ) : null}
        {unpublished ? (
          <>
            <span
              className={cn("bg-primary size-1.5 shrink-0 rounded-full", !warned && "ml-auto")}
              aria-hidden="true"
            />
            <span className="sr-only">{t("unpublished")}</span>
          </>
        ) : null}
      </span>
      <span className={cn("block truncate", label === null ? "text-foreground font-medium" : "text-muted-foreground")}>
        {label ?? t("noWorker")}
      </span>
    </button>
  );
}
