import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { addDays } from "@/lib/time";
import { cn } from "@/lib/utils";

type Mode = "site" | "worker";

function href(week: string | null, mode: Mode) {
  const p = new URLSearchParams();
  if (week) p.set("week", week);
  if (mode === "worker") p.set("view", "worker");
  const qs = p.toString();
  return qs ? `/app/schedule?${qs}` : "/app/schedule";
}

export function WeekNav({ weekStart, mode }: { weekStart: string; mode: Mode }) {
  const toggle: { mode: Mode; label: string }[] = [
    { mode: "site", label: "Por local" }, // i18n
    { mode: "worker", label: "Por trabalhador" }, // i18n
  ];
  return (
    <nav aria-label="Navegação da semana" /* i18n */ className="flex items-center gap-3">
      <div className="flex items-center gap-1">
        <Link
          href={href(addDays(weekStart, -7), mode)}
          aria-label="Semana anterior" // i18n
          className={buttonVariants({ variant: "outline", size: "icon" })}
        >
          <ChevronLeft aria-hidden="true" />
        </Link>
        <Link href={href(null, mode)} className={buttonVariants({ variant: "outline", size: "default" })}>
          Hoje {/* i18n */}
        </Link>
        <Link
          href={href(addDays(weekStart, 7), mode)}
          aria-label="Semana seguinte" // i18n
          className={buttonVariants({ variant: "outline", size: "icon" })}
        >
          <ChevronRight aria-hidden="true" />
        </Link>
      </div>
      <div className="bg-muted flex items-center gap-0.5 rounded-md p-0.5">
        {toggle.map((t) => {
          const active = t.mode === mode;
          return (
            <Link
              key={t.mode}
              href={href(weekStart, t.mode)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "focus-visible:ring-ring/50 rounded-sm px-3 py-1.5 text-sm font-medium outline-none focus-visible:ring-[3px]",
                active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
