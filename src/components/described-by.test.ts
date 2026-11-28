import { describe, expect, it } from "vitest";

import { describedBy } from "./described-by";

describe("describedBy", () => {
  it("returns undefined without hint or error", () => {
    expect(describedBy("name", {})).toBeUndefined();
  });
  it("returns the hint id", () => {
    expect(describedBy("name", { hint: "h" })).toBe("name-hint");
  });
  it("returns the error id", () => {
    expect(describedBy("name", { error: "e" })).toBe("name-error");
  });
  it("joins both ids with a space", () => {
    expect(describedBy("name", { hint: "h", error: "e" })).toBe("name-hint name-error");
  });
  it("ignores empty strings", () => {
    expect(describedBy("name", { hint: "", error: "" })).toBeUndefined();
  });
});
