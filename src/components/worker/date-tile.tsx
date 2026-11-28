import { cn } from "@/lib/utils";

/** Small rounded date tile ("Mon / 13"). Today is filled primary. */
export function DateTile({ weekday, day, today }: { weekday: string; day: number; today?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-14 shrink-0 flex-col items-center justify-center rounded-xl leading-tight",
        today ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
      )}
    >
      <span className="text-xs font-medium uppercase">{weekday}</span>
      <span className="text-lg font-semibold tabular-nums">{day}</span>
    </span>
  );
}
