import type { Message, MessageChannel, MessageKind } from "@/server/types";

export const messageKindLabel: Record<MessageKind, string> = {
  invite: "Convite",
  schedule_published: "Horário publicado",
  schedule_changed: "Horário alterado",
  shift_reminder: "Lembrete",
  replacement_offer: "Oferta de substituição",
  replacement_taken: "Turno já coberto",
}; // i18n

export const messageChannelLabel: Record<MessageChannel, string> = {
  whatsapp: "WhatsApp",
  sms: "SMS",
};

const timeFormat = new Intl.DateTimeFormat("pt-PT", {
  timeZone: "Europe/Lisbon",
  hour: "2-digit",
  minute: "2-digit",
});

export function messageStatusLabel(m: Pick<Message, "status" | "sendAfter">): string {
  if (m.status === "sent") return "Enviada"; // i18n
  if (m.status === "failed") return "Falhou"; // i18n
  return `Em espera até ${timeFormat.format(new Date(m.sendAfter))}`; // i18n
}
