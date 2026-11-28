import { describe, expect, it } from "vitest";

import { lisbonTime, messageChannelKey, messageKindKey, messageStatusInfo } from "./labels";

describe("message labels", () => {
  it("maps every kind to a camelCase key", () => {
    expect(messageKindKey.invite).toBe("invite");
    expect(messageKindKey.schedule_published).toBe("schedulePublished");
    expect(messageKindKey.schedule_changed).toBe("scheduleChanged");
    expect(messageKindKey.shift_reminder).toBe("shiftReminder");
    expect(messageKindKey.replacement_offer).toBe("replacementOffer");
    expect(messageKindKey.replacement_taken).toBe("replacementTaken");
  });

  it("maps channels", () => {
    expect(messageChannelKey).toEqual({ whatsapp: "whatsapp", sms: "sms" });
  });

  it("maps sent and failed", () => {
    const sendAfter = "2026-01-15T10:00:00.000Z";
    expect(messageStatusInfo({ status: "sent", sendAfter })).toEqual({ key: "sent" });
    expect(messageStatusInfo({ status: "failed", sendAfter })).toEqual({ key: "failed" });
  });

  it("keeps the release time for queued messages", () => {
    const sendAfter = "2026-01-15T07:30:00.000Z";
    expect(messageStatusInfo({ status: "queued", sendAfter })).toEqual({ key: "queued", releaseAt: sendAfter });
  });

  it("formats the Lisbon release time", () => {
    // January: Lisbon = UTC. July: Lisbon = UTC+1.
    expect(lisbonTime("2026-01-15T07:30:00.000Z", "pt-PT")).toBe("07:30");
    expect(lisbonTime("2026-07-15T07:30:00.000Z", "pt-PT")).toBe("08:30");
  });
});
