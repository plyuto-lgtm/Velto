import Link from "next/link";
import { Check, Circle } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ChecklistStep = { key: string; label: string; done: boolean };

export function SetupChecklist({
  title,
  progressLabel,
  actionLabel,
  steps,
}: {
  title: string;
  progressLabel: string;
  /** Label of the pill on the first open step. */
  actionLabel: string;
  steps: ChecklistStep[];
}) {
  const done = steps.filter((s) => s.done).length;
  const firstOpen = steps.find((s) => !s.done)?.key;
  return (
    <section aria-labelledby="setup-checklist-title" className="border-border bg-card rounded-lg border">
      <div className="flex items-center justify-between gap-4 px-4 pt-3">
        <h2 id="setup-checklist-title" className="text-sm font-medium">
          {title}
        </h2>
        <p className="text-muted-foreground text-xs tabular-nums" aria-label={progressLabel}>
          {done}/{steps.length}
        </p>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={done}
        aria-label={progressLabel}
        className="bg-muted mx-4 mt-2 h-1 overflow-hidden rounded-full"
      >
        <div className="bg-primary h-full rounded-full" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <ul className="p-2">
        {steps.map((s) => (
          <li key={s.key}>
            <Link
              href={`/app/setup?step=${s.key}`}
              className="focus-visible:ring-ring/50 hover:bg-accent/60 flex min-h-8 items-center gap-2.5 rounded-md px-2 py-1 text-[13px] outline-none focus-visible:ring-[3px]"
            >
              {s.done ? (
                <span className="bg-primary text-primary-foreground flex size-4 shrink-0 items-center justify-center rounded-full">
                  <Check className="size-3" aria-hidden="true" />
                </span>
              ) : (
                <Circle className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
              )}
              <span className={cn("flex-1", s.done && "text-muted-foreground")}>{s.label}</span>
              {s.key === firstOpen ? (
                <span className={cn(buttonVariants({ size: "sm" }), "h-6 rounded-full px-2.5 text-xs")}>
                  {actionLabel}
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
