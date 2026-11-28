import { describe, expect, it } from "vitest";

import type { Shift } from "@/server/types";

import { buildCalendar, shiftToEvent, type CalendarEvent } from "./ics";

const NOW = new Date("2026-03-01T10:00:00.000Z");

const event = (over: Partial<CalendarEvent> = {}): CalendarEvent => ({
  uid: "shift-1@velto",
  startsAt: "2026-03-02T07:00:00.000Z",
  endsAt: "2026-03-02T10:00:00.000Z",
  title: "Escritório Alfa",
  updatedAt: "2026-03-01T09:30:15.000Z",
  ...over,
});

const shift = (over: Partial<Shift> = {}): Shift => ({
  id: "shift-1",
  companyId: "company-demo",
  siteId: "site-1",
  workerId: "worker-1",
  date: "2026-03-02",
  start: "07:00",
  end: "10:00",
  startsAt: "2026-03-02T07:00:00.000Z",
  endsAt: "2026-03-02T10:00:00.000Z",
  note: null,
  ruleId: null,
  cancelledAt: null,
  publishedAt: null,
  publishedWorkerId: null,
  updatedAt: "2026-03-01T09:30:15.000Z",
  ...over,
});

const site = { name: "Escritório Alfa", address: "Rua Exemplo 1, Lisboa" };

describe("buildCalendar", () => {
  it("has the calendar envelope and uses CRLF everywhere", () => {
    const out = buildCalendar({ name: "Horário", events: [event()], now: NOW });
    expect(out.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(out.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(out.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    for (const line of [
      "VERSION:2.0",
      "PRODID:-//Velto//Schedule//PT",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:Horário",
      "X-WR-TIMEZONE:Europe/Lisbon",
      "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
      "X-PUBLISHED-TTL:PT1H",
    ]) {
      expect(out).toContain(`\r\n${line}\r\n`);
    }
  });

  it("writes UTC times as YYYYMMDDTHHMMSSZ", () => {
    const out = buildCalendar({ name: "x", events: [event()], now: NOW });
    expect(out).toContain("DTSTAMP:20260301T100000Z\r\n");
    expect(out).toContain("DTSTART:20260302T070000Z\r\n");
    expect(out).toContain("DTEND:20260302T100000Z\r\n");
    expect(out).toContain("LAST-MODIFIED:20260301T093015Z\r\n");
  });

  it("emits the required event properties and omits empty optional ones", () => {
    const out = buildCalendar({ name: "x", events: [event({ sequence: 3 })], now: NOW });
    expect(out).toContain("UID:shift-1@velto\r\n");
    expect(out).toContain("SUMMARY:Escritório Alfa\r\n");
    expect(out).toContain("STATUS:CONFIRMED\r\n");
    expect(out).toContain("SEQUENCE:3\r\n");
    expect(out).not.toContain("LOCATION");
    expect(out).not.toContain("DESCRIPTION");
    expect(out).not.toContain("URL:");
  });

  it("escapes backslash, semicolon, comma and newlines in text", () => {
    const out = buildCalendar({
      name: "x",
      events: [event({ title: "A;B,C\\D", description: "linha 1\nlinha 2\r\nlinha 3" })],
      now: NOW,
    });
    expect(out).toContain("SUMMARY:A\;B\\,C\\\\D\r\n");
    expect(out).toContain("DESCRIPTION:linha 1\\nlinha 2\\nlinha 3\r\n");
  });

  it("folds long lines at 75 octets and unfolding restores the original", () => {
    const description = "palavra ".repeat(40).trim();
    const out = buildCalendar({ name: "x", events: [event({ description })], now: NOW });
    const lines = out.split("\r\n");
    for (const l of lines) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    expect(lines.some((l) => l.startsWith(" "))).toBe(true);
    const unfolded = out.replace(/\r\n /g, "");
    expect(unfolded).toContain(`DESCRIPTION:${description}\r\n`);
  });

  it("never splits a multi-byte UTF-8 character when folding", () => {
    const title = "ção".repeat(60);
    const out = buildCalendar({ name: "x", events: [event({ title })], now: NOW });
    const lines = out.split("\r\n");
    for (const l of lines) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    expect(out).not.toContain("�");
    expect(out.replace(/\r\n /g, "")).toContain(`SUMMARY:${title}\r\n`);
  });

  it("marks cancelled events", () => {
    const out = buildCalendar({ name: "x", events: [event({ status: "CANCELLED" })], now: NOW });
    expect(out).toContain("STATUS:CANCELLED\r\n");
    expect(out).not.toContain("STATUS:CONFIRMED");
  });
});

describe("shiftToEvent", () => {
  it("maps site, uid, note, checklist and link", () => {
    const e = shiftToEvent(shift({ note: "Trazer chaves, por favor" }), site, {
      baseUrl: "https://velto.example/",
      checklist: ["Aspirar", "Limpar WC"],
    });
    expect(e.uid).toBe("shift-1@velto");
    expect(e.title).toBe("Escritório Alfa");
    expect(e.location).toBe("Rua Exemplo 1, Lisboa");
    expect(e.status).toBe("CONFIRMED");
    expect(e.description).toContain("Trazer chaves, por favor");
    expect(e.description).toContain("Tarefas:\n- Aspirar\n- Limpar WC");
    expect(e.description).toContain("https://velto.example/w");
    expect(e.description).not.toContain("//w");
  });

  it("is CANCELLED when the shift was cancelled", () => {
    const e = shiftToEvent(shift({ cancelledAt: "2026-03-01T11:00:00.000Z" }), site, { baseUrl: "https://v.example" });
    expect(e.status).toBe("CANCELLED");
    expect(e.description).not.toContain("Tarefas:");
  });

  it("does not leak site access notes", () => {
    const withNotes = { ...site, accessNotes: "Código do alarme ZXQ77" } as unknown as {
      name: string;
      address: string;
    };
    const e = shiftToEvent(shift(), withNotes, { baseUrl: "https://v.example" });
    const out = buildCalendar({ name: "x", events: [e], now: NOW });
    expect(out).not.toContain("alarme");
    expect(out).not.toContain("accessNotes");
    expect(out).not.toContain("ZXQ77");
  });
});
