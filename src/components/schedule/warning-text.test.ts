import { describe, expect, it } from "vitest";

import { warningText } from "./warning-text";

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
    expect(warningText({ kind: "double_booking", workerId: "w1", shiftIds: ["a", "b"] }, ctx)).toBe(
      "Trabalhador Um tem dois turnos ao mesmo tempo (ter 07:00)",
    );
  });
  it("worker over hours", () => {
    expect(warningText({ kind: "worker_over_hours", workerId: "w1", planned: 24, contract: 20 }, ctx)).toBe(
      "Trabalhador Um: 24 h planeadas, contrato 20 h",
    );
  });
  it("site over hours with decimal comma", () => {
    expect(warningText({ kind: "site_over_hours", siteId: "s1", planned: 92.5, contract: 80 }, ctx)).toBe(
      "Escritório Alfa: 92,5 h planeadas este mês, contrato 80 h",
    );
  });
  it("uncovered", () => {
    expect(warningText({ kind: "uncovered", shiftId: "b" }, ctx)).toBe(
      "Turno sem trabalhador: Escritório Alfa, qua 07:00",
    );
  });
});
