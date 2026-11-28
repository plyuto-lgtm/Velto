import { describe, expect, it } from "vitest";

import en from "@/messages/en";
import pt from "@/messages/pt-PT";

import { localeFromHeader } from "./config";

function keys(obj: unknown, prefix = ""): string[] {
  if (typeof obj !== "object" || obj === null) return [prefix];
  return Object.entries(obj).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

describe("messages", () => {
  it("EN has exactly the same keys as PT-PT", () => {
    expect(keys(en).sort()).toEqual(keys(pt).sort());
  });

  it("has no empty strings", () => {
    for (const m of [pt, en]) {
      const empty = keys(m).filter(
        (k) => k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], m) === "",
      );
      expect(empty).toEqual([]);
    }
  });
});

describe("localeFromHeader", () => {
  it("picks the first supported language", () => {
    expect(localeFromHeader("en-GB,en;q=0.9")).toBe("en");
    expect(localeFromHeader("pt-BR,pt;q=0.9,en;q=0.8")).toBe("pt-PT");
    expect(localeFromHeader("fr-FR,en;q=0.5")).toBe("en");
    expect(localeFromHeader("de")).toBeNull();
    expect(localeFromHeader(null)).toBeNull();
  });
});
