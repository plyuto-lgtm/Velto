import type { AbsenceReason, OfferStatus } from "@/server/types";

export const absenceReasons: AbsenceReason[] = ["sick", "family", "transport", "other"];
export const offerStatuses: OfferStatus[] = ["pending", "accepted", "declined", "too_late"];

export function isAbsenceReason(v: string): v is AbsenceReason {
  return (absenceReasons as string[]).includes(v);
}

export function isOfferStatus(v: string): v is OfferStatus {
  return (offerStatuses as string[]).includes(v);
}

/** Message key suffix (namespace `cover`, `actor.*`) for who recorded an absence, or null. */
export function absenceActorKey(actor: string): "worker" | "owner" | null {
  if (actor.startsWith("worker:")) return "worker";
  if (actor.startsWith("owner:")) return "owner";
  return null;
}
