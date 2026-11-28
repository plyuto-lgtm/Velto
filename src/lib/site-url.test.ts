import { describe, expect, it } from "vitest";
import { siteCheckInUrl } from "./site-url";

describe("siteCheckInUrl", () => {
  it("builds the worker URL from an origin", () => {
    expect(siteCheckInUrl("abc123", "https://velto.example")).toBe("https://velto.example/w/s/abc123");
  });

  it("strips trailing slashes from the origin", () => {
    expect(siteCheckInUrl("abc", "https://velto.example/")).toBe("https://velto.example/w/s/abc");
  });

  it("encodes the token", () => {
    expect(siteCheckInUrl("a/b c", "https://x.test")).toBe("https://x.test/w/s/a%2Fb%20c");
  });

  it("falls back to localhost when no origin is available", () => {
    const prev = process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.NEXT_PUBLIC_APP_URL;
    try {
      expect(siteCheckInUrl("t")).toBe("http://localhost:3000/w/s/t");
    } finally {
      if (prev !== undefined) process.env.NEXT_PUBLIC_APP_URL = prev;
    }
  });
});
