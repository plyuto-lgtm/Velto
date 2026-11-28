import type { TodayItem, TodayStatus } from "@/server/repo/today";

export type TodayBadgeVariant = "destructive" | "warning" | "success" | "secondary" | "outline";

const VARIANT: Record<TodayStatus, TodayBadgeVariant> = {
  late: "destructive",
  uncovered: "warning",
  in: "success",
  upcoming: "secondary",
  done: "outline",
};

export type TodayStatusMessage = { key: "late" | "lateMin" | "uncovered" | "in" | "upcoming" | "done"; min?: number };

/** Message key (under `today.status`) and values for a row's status badge; translate in the component. */
export function todayStatusMessage(item: Pick<TodayItem, "status" | "lateMin">): TodayStatusMessage {
  if (item.status === "late" && item.lateMin !== null) return { key: "lateMin", min: item.lateMin };
  return { key: item.status };
}

export function todayStatusVariant(status: TodayStatus): TodayBadgeVariant {
  return VARIANT[status];
}
