import type { TodayItem, TodayStatus } from "@/server/repo/today";

export type TodayBadgeVariant = "destructive" | "warning" | "success" | "secondary" | "outline";

const LABEL: Record<TodayStatus, string> = {
  late: "Atrasado",
  uncovered: "Por cobrir",
  in: "Em curso",
  upcoming: "A seguir",
  done: "Concluído",
}; // i18n

const VARIANT: Record<TodayStatus, TodayBadgeVariant> = {
  late: "destructive",
  uncovered: "warning",
  in: "success",
  upcoming: "secondary",
  done: "outline",
};

export function todayStatusLabel(item: Pick<TodayItem, "status" | "lateMin">): string {
  if (item.status === "late" && item.lateMin !== null) return `${LABEL.late} · ${item.lateMin} min`;
  return LABEL[item.status];
}

export function todayStatusVariant(status: TodayStatus): TodayBadgeVariant {
  return VARIANT[status];
}
