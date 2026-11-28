import { dayAnchor } from "@/lib/week-strip";
import { cn } from "@/lib/utils";

export type StripDay = { date: string; letter: string; day: number; label: string; today: boolean; hasShift: boolean };

/** 7-day strip; each day is an in-page anchor to its row in the list. */
export function WeekStrip({ days, ariaLabel }: { days: StripDay[]; ariaLabel: string }) {
  return (
    <nav aria-label={ariaLabel} className="grid grid-cols-7 gap-1">
      {days.map((d) => (
        <a
          key={d.date}
          href={`#${dayAnchor(d.date)}`}
          aria-label={d.label}
          aria-current={d.today ? "date" : undefined}
          className="focus-visible:ring-ring/50 flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-lg outline-none focus-visible:ring-[3px]"
        >
          <span className="text-muted-foreground text-xs font-medium uppercase">{d.letter}</span>
          <span
            className={cn(
              "flex size-9 items-center justify-center rounded-full text-sm font-semibold tabular-nums",
              d.today && "bg-primary text-primary-foreground",
            )}
          >
            {d.day}
          </span>
          <span
            aria-hidden="true"
            className={cn("size-1.5 rounded-full", d.hasShift ? "bg-primary" : "bg-transparent")}
          />
        </a>
      ))}
    </nav>
  );
}
