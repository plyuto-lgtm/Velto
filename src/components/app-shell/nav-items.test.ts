import { describe, expect, it } from "vitest";
import { isActive, navItems } from "./nav-items";

describe("isActive", () => {
  it("matches /app only exactly", () => {
    expect(isActive("/app", "/app")).toBe(true);
    expect(isActive("/app/sites", "/app")).toBe(false);
  });

  it("matches the href itself and sub-paths", () => {
    expect(isActive("/app/sites", "/app/sites")).toBe(true);
    expect(isActive("/app/sites/123", "/app/sites")).toBe(true);
  });

  it("does not match prefixes that are not path segments", () => {
    expect(isActive("/app/sitesx", "/app/sites")).toBe(false);
    expect(isActive("/app/workers", "/app/sites")).toBe(false);
  });
});

describe("navItems", () => {
  it("has seven items starting with /app", () => {
    expect(navItems).toHaveLength(7);
    expect(navItems[0]?.href).toBe("/app");
  });
});
