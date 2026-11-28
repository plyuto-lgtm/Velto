import { describe, expect, it } from "vitest";

import {
  elapsedSeconds,
  formatHms,
  remainingMinutes,
  shiftProgress,
  splitMinutes,
  startsInMinutes,
  toHms,
} from "./shift-progress";

const MIN = 60_000;

describe("shift-progress", () => {
  it("computes elapsed seconds, never negative", () => {
    expect(elapsedSeconds(1000, 4999)).toBe(3);
    expect(elapsedSeconds(5000, 1000)).toBe(0);
  });
  it("formats H:MM:SS", () => {
    expect(toHms(3725)).toEqual({ h: 1, m: 2, s: 5 });
    expect(formatHms(0)).toBe("0:00:00");
    expect(formatHms(3725)).toBe("1:02:05");
    expect(formatHms(37 * 3600 + 59)).toBe("37:00:59");
  });
  it("clamps progress to 0..1", () => {
    expect(shiftProgress(0, 100, -10)).toBe(0);
    expect(shiftProgress(0, 100, 25)).toBe(0.25);
    expect(shiftProgress(0, 100, 500)).toBe(1);
    expect(shiftProgress(100, 100, 50)).toBe(0);
  });
  it("returns minutes left or over", () => {
    expect(remainingMinutes(130 * MIN, 0)).toEqual({ left: 130, over: 0 });
    expect(remainingMinutes(MIN, MIN / 2)).toEqual({ left: 1, over: 0 });
    expect(remainingMinutes(0, 15 * MIN)).toEqual({ left: 0, over: 15 });
  });
  it("starts-in only under the window", () => {
    expect(startsInMinutes(25 * MIN, 0)).toBe(25);
    expect(startsInMinutes(119 * MIN, 0)).toBe(119);
    expect(startsInMinutes(120 * MIN, 0)).toBeNull();
    expect(startsInMinutes(0, MIN)).toBeNull();
  });
  it("splits minutes", () => {
    expect(splitMinutes(130)).toEqual({ h: 2, m: 10 });
    expect(splitMinutes(15)).toEqual({ h: 0, m: 15 });
  });
});
