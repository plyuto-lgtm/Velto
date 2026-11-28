import type { Message, MessageChannel, MessageKind } from "@/server/types";

/** Keys into `messages.kind`; translate in the component. */
export const messageKindKey = {
  invite: "invite",
  schedule_published: "schedulePublished",
  schedule_changed: "scheduleChanged",
  shift_reminder: "shiftReminder",
  replacement_offer: "replacementOffer",
  replacement_taken: "replacementTaken",
} as const satisfies Record<MessageKind, string>;

/** Keys into `messages.channel`. */
export const messageChannelKey = {
  whatsapp: "whatsapp",
  sms: "sms",
} as const satisfies Record<MessageChannel, string>;

/** Key into `messages.status`, plus the release time for queued messages. */
export function messageStatusInfo(m: Pick<Message, "status" | "sendAfter">): {
  key: "sent" | "failed" | "queued";
  releaseAt?: string;
} {
  if (m.status === "sent") return { key: "sent" };
  if (m.status === "failed") return { key: "failed" };
  return { key: "queued", releaseAt: m.sendAfter };
}

/** Clock time in Europe/Lisbon, formatted for the given locale. */
export function lisbonTime(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { timeZone: "Europe/Lisbon", hour: "2-digit", minute: "2-digit" }).format(
    new Date(iso),
  );
}
