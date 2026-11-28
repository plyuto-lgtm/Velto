import { describe, expect, it } from "vitest";

import { renderMessage, shiftLine } from "./message-templates";

const line = { date: "2026-11-30", start: "07:00", end: "10:00", siteName: "Escritório Alfa" };

describe("message templates", () => {
  it("formats a shift line per language", () => {
    expect(shiftLine(line, "pt-PT")).toBe("seg 30/11 07:00–10:00 Escritório Alfa");
    expect(shiftLine(line, "en")).toBe("Mon 30/11 07:00–10:00 Escritório Alfa");
    expect(shiftLine({ ...line, cancelled: true }, "pt-PT")).toBe("seg 30/11: cancelado (Escritório Alfa)");
  });

  it("lists every changed shift and the link", () => {
    const body = renderMessage(
      { kind: "schedule_changed", lines: [line, { ...line, date: "2026-12-02" }], url: "https://x/w/week" },
      "pt-PT",
    );
    expect(body).toContain("O seu horário mudou");
    expect(body.split("\n")).toHaveLength(4);
    expect(body).toContain("https://x/w/week");
  });

  it("renders every kind in both languages", () => {
    for (const lang of ["pt-PT", "en"] as const) {
      expect(renderMessage({ kind: "invite", firstName: "Ana", url: "u" }, lang)).toContain("u");
      expect(renderMessage({ kind: "shift_reminder", line, url: "u" }, lang)).toContain("07:00");
      expect(renderMessage({ kind: "replacement_offer", line, url: "u" }, lang)).toContain("u");
      expect(renderMessage({ kind: "replacement_taken", line }, lang)).toContain("07:00");
    }
  });
});
