import { describe, expect, it } from "vitest";

import ptPT from "@/messages/pt-PT/schedule.json";

import { warningText, type WarningT } from "./warning-text";

// Minimal ICU-free lookup over the PT-PT messages: enough for these flat {name} templates.
const t: WarningT = (key, values = {}) => {
  const msg = key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], ptPT) as string;
  return msg.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k]));
};
const fmt = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");

const ctx = {
  workers: [{ id: "w1", name: "Trabalhador Um" }],
  sites: [{ id: "s1", name: "Escritório Alfa" }],
  shifts: [
    { id: "a", date: "2026-03-03", start: "07:00", end: "09:00", siteId: "s1" },
    { id: "b", date: "2026-03-04", start: "07:00", end: "09:00", siteId: "s1" },
  ],
};

describe("warningText", () => {
  it("double booking", () => {
    expect(warningText({ kind: "double_booking", workerId: "w1", shiftIds: ["a", "b"] }, ctx, t, fmt)).toBe(
      "Trabalhador Um tem dois turnos ao mesmo tempo (ter 07:00)",
    );
  });
  it("worker over hours", () => {
    expect(warningText({ kind: "worker_over_hours", workerId: "w1", planned: 24, contract: 20 }, ctx, t, fmt)).toBe(
      "Trabalhador Um: 24 h planeadas, contrato 20 h",
    );
  });
  it("site over hours with decimal comma", () => {
    expect(warningText({ kind: "site_over_hours", siteId: "s1", planned: 92.5, contract: 80 }, ctx, t, fmt)).toBe(
      "Escritório Alfa: 92,5 h planeadas este mês, contrato 80 h",
    );
  });
  it("uncovered", () => {
    expect(warningText({ kind: "uncovered", shiftId: "b" }, ctx, t, fmt)).toBe(
      "Turno sem trabalhador: Escritório Alfa, qua 07:00",
    );
  });
  it("uncovered without a known shift", () => {
    expect(warningText({ kind: "uncovered", shiftId: "zz" }, ctx, t, fmt)).toBe("Turno sem trabalhador: Local");
  });
});
