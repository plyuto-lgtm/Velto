// @vitest-environment node
import { describe, expect, it } from "vitest";

import { todayStats } from "./stats";

describe("todayStats", () => {
  it("maps counts and tones", () => {
    const s = todayStats({ late: 2, uncovered: 1, in: 5, upcoming: 3, done: 4 });
    expect(s.map((x) => [x.key, x.value, x.tone])).toEqual([
      ["working", 5, "success"],
      ["late", 2, "destructive"],
      ["uncovered", 1, "warning"],
      ["done", 4, "outline"],
    ]);
  });
  it("is neutral when nothing is wrong", () => {
    const s = todayStats({ late: 0, uncovered: 0, in: 0, upcoming: 2, done: 0 });
    expect(s.every((x) => x.tone === "outline")).toBe(true);
  });
});
