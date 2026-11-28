import { describe, expect, it } from "vitest";

import { calendarUrls } from "./calendar-url";

describe("calendarUrls", () => {
  it("builds https and webcal urls", () => {
    expect(calendarUrls("app.velto.pt", "abc")).toEqual({
      https: "https://app.velto.pt/w/cal/abc.ics",
      webcal: "webcal://app.velto.pt/w/cal/abc.ics",
    });
  });

  it("keeps http for local development", () => {
    const urls = calendarUrls("localhost:3000", "abc", "http");
    expect(urls.https).toBe("http://localhost:3000/w/cal/abc.ics");
    expect(urls.webcal).toBe("webcal://localhost:3000/w/cal/abc.ics");
  });
});
