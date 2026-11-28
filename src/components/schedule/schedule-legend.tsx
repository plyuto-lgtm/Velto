import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";

import type { ScheduleCounts } from "@/components/schedule/aggregates";
import { cn } from "@/lib/utils";

/** Compact legend under the grid. Markers match the shift chips. */
export function ScheduleLegend({ counts }: { counts: ScheduleCounts }) {
  const t = useTranslations("schedule.legend");
  const swatch = "inline-block h-3 w-5 shrink-0 rounded-sm border";
  return (
    <ul
      aria-label={t("ariaLabel")}
      className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs"
    >
      <li className="flex items-center gap-1.5">
        <span aria-hidden className={cn(swatch, "bg-card")} />
        {t("published", { count: counts.published })}
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className={cn(swatch, "bg-card border-dashed")} />
        {t("unpublished", { count: counts.unpublished })}
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className={cn(swatch, "bg-warning/15")} />
        {t("uncovered", { count: counts.uncovered })}
      </li>
      <li className="flex items-center gap-1.5">
        <AlertTriangle aria-hidden className="text-destructive size-3" />
        {t("warnings", { count: counts.warnings })}
      </li>
    </ul>
  );
}
