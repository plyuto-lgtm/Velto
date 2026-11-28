// @vitest-environment node
import { describe, expect, it } from "vitest";

import { todayStatusMessage, todayStatusVariant } from "./status";

describe("today status", () => {
  it("keys late shifts with minutes", () => {
    expect(todayStatusMessage({ status: "late", lateMin: 20 })).toEqual({ key: "lateMin", min: 20 });
  });
  it("keys the other statuses", () => {
    expect(todayStatusMessage({ status: "late", lateMin: null })).toEqual({ key: "late" });
    expect(todayStatusMessage({ status: "uncovered", lateMin: null })).toEqual({ key: "uncovered" });
    expect(todayStatusMessage({ status: "in", lateMin: 21 })).toEqual({ key: "in" });
    expect(todayStatusMessage({ status: "upcoming", lateMin: null })).toEqual({ key: "upcoming" });
    expect(todayStatusMessage({ status: "done", lateMin: null })).toEqual({ key: "done" });
  });
  it("maps tones", () => {
    expect(todayStatusVariant("late")).toBe("destructive");
    expect(todayStatusVariant("uncovered")).toBe("warning");
    expect(todayStatusVariant("in")).toBe("success");
    expect(todayStatusVariant("upcoming")).toBe("secondary");
    expect(todayStatusVariant("done")).toBe("outline");
  });
});
