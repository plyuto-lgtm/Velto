import { describe, expect, it } from "vitest";

import { messageChannelLabel, messageKindLabel, messageStatusLabel } from "./labels";

describe("message labels", () => {
  it("labels every kind in PT-PT", () => {
    expect(messageKindLabel.invite).toBe("Convite");
    expect(messageKindLabel.schedule_published).toBe("Horário publicado");
    expect(messageKindLabel.schedule_changed).toBe("Horário alterado");
    expect(messageKindLabel.shift_reminder).toBe("Lembrete");
    expect(messageKindLabel.replacement_offer).toBe("Oferta de substituição");
    expect(messageKindLabel.replacement_taken).toBe("Turno já coberto");
  });

  it("labels channels", () => {
    expect(messageChannelLabel).toEqual({ whatsapp: "WhatsApp", sms: "SMS" });
  });

  it("labels sent and failed", () => {
    const sendAfter = "2026-01-15T10:00:00.000Z";
    expect(messageStatusLabel({ status: "sent", sendAfter })).toBe("Enviada");
    expect(messageStatusLabel({ status: "failed", sendAfter })).toBe("Falhou");
  });

  it("shows the Lisbon release time for queued messages", () => {
    // January: Lisbon = UTC.
    expect(messageStatusLabel({ status: "queued", sendAfter: "2026-01-15T07:30:00.000Z" })).toBe("Em espera até 07:30");
    // July: Lisbon = UTC+1.
    expect(messageStatusLabel({ status: "queued", sendAfter: "2026-07-15T07:30:00.000Z" })).toBe("Em espera até 08:30");
  });
});
