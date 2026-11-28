import type { AbsenceReason, OfferStatus } from "@/server/types";

export const absenceReasonLabel: Record<AbsenceReason, string> = {
  sick: "Doente",
  family: "Família",
  transport: "Transporte",
  other: "Outro",
}; // i18n

export const offerStatusLabel: Record<OfferStatus, string> = {
  pending: "Pendente",
  accepted: "Aceitou",
  declined: "Recusou",
  too_late: "Tarde demais",
}; // i18n

export const absenceReasons = Object.keys(absenceReasonLabel) as AbsenceReason[];

/** Label for a reason or status string coming from a server action; falls back to the raw value. */
export function labelOf<T extends string>(map: Record<T, string>, key: string): string {
  return (map as Record<string, string>)[key] ?? key;
}

export function absenceActorLabel(actor: string): string {
  if (actor.startsWith("worker:")) return "Pelo trabalhador"; // i18n
  if (actor.startsWith("owner:")) return "Pelo escritório"; // i18n
  return "";
}
