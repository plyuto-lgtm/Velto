// @vitest-environment node
import { describe, expect, it } from "vitest";

import { todayStatusLabel, todayStatusVariant } from "./status";

describe("today status", () => {
  it("labels late shifts with minutes", () => {
    expect(todayStatusLabel({ status: "late", lateMin: 20 })).toBe("Atrasado · 20 min");
  });
  it("labels the other statuses", () => {
    expect(todayStatusLabel({ status: "late", lateMin: null })).toBe("Atrasado");
    expect(todayStatusLabel({ status: "uncovered", lateMin: null })).toBe("Por cobrir");
    expect(todayStatusLabel({ status: "in", lateMin: 21 })).toBe("Em curso");
    expect(todayStatusLabel({ status: "upcoming", lateMin: null })).toBe("A seguir");
    expect(todayStatusLabel({ status: "done", lateMin: null })).toBe("Concluído");
  });
  it("maps tones", () => {
    expect(todayStatusVariant("late")).toBe("destructive");
    expect(todayStatusVariant("uncovered")).toBe("warning");
    expect(todayStatusVariant("in")).toBe("success");
    expect(todayStatusVariant("upcoming")).toBe("secondary");
    expect(todayStatusVariant("done")).toBe("outline");
  });
});
