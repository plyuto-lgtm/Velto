import { describe, expect, it } from "vitest";

import { afterRemoval, issuesHref, neighbours } from "./peek";

const ids = ["a", "b", "c"];

describe("neighbours", () => {
  it("returns both sides in the middle", () => expect(neighbours(ids, "b")).toEqual({ prev: "a", next: "c" }));
  it("has no prev at the start", () => expect(neighbours(ids, "a")).toEqual({ prev: null, next: "b" }));
  it("has no next at the end", () => expect(neighbours(ids, "c")).toEqual({ prev: "b", next: null }));
  it("is empty for null or unknown ids", () => {
    expect(neighbours(ids, null)).toEqual({ prev: null, next: null });
    expect(neighbours(ids, "x")).toEqual({ prev: null, next: null });
  });
});

describe("afterRemoval", () => {
  it("prefers the next item", () => expect(afterRemoval(ids, "a")).toBe("b"));
  it("falls back to the previous item", () => expect(afterRemoval(ids, "c")).toBe("b"));
  it("is null for a single item", () => expect(afterRemoval(["a"], "a")).toBeNull());
});

describe("issuesHref", () => {
  it("builds the list and selection urls", () => {
    expect(issuesHref("open")).toBe("/app/issues");
    expect(issuesHref("open", "a")).toBe("/app/issues?issue=a");
    expect(issuesHref("resolved", "a")).toBe("/app/issues?status=resolved&issue=a");
    expect(issuesHref("resolved")).toBe("/app/issues?status=resolved");
  });
});
