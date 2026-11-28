import { describe, expect, it } from "vitest";

import {
  buildSections,
  flatten,
  isEditableTarget,
  matchScore,
  monthOf,
  moveIndex,
  normalize,
  type CommandItem,
} from "./command-items";

const item = (id: string, group: CommandItem["group"], label: string, secondary?: string): CommandItem => ({
  id,
  group,
  label,
  secondary,
  href: `/app/${id}`,
  iconKey: id,
});

describe("normalize", () => {
  it("lowercases and strips diacritics", () => {
    expect(normalize("Armazém Ação")).toBe("armazem acao");
  });
});

describe("matchScore", () => {
  it("matches without accents or case", () => {
    expect(matchScore("armazem", "Armazém Central")).toBe(0);
  });
  it("ranks word prefix above substring", () => {
    expect(matchScore("cen", "Armazém Central")).toBe(0);
    expect(matchScore("ntral", "Armazém Central")).toBe(1);
  });
  it("matches secondary text last", () => {
    expect(matchScore("lisboa", "Site 1", "Rua A, Lisboa")).toBe(2);
  });
  it("requires every token", () => {
    expect(matchScore("site zzz", "Site 1")).toBeNull();
    expect(matchScore("site 1", "Site 1")).toBe(0);
  });
  it("returns null without a match", () => {
    expect(matchScore("xyz", "Site 1")).toBeNull();
  });
});

describe("buildSections", () => {
  const sites = Array.from({ length: 8 }, (_, i) => item(`s${i}`, "sites", `Site ${i}`));
  const workers = Array.from({ length: 7 }, (_, i) => item(`w${i}`, "workers", `Worker ${i}`));
  const all = [item("a", "actions", "Export month"), item("p", "pages", "Today"), ...sites, ...workers];

  it("empty query limits sites and workers to 5", () => {
    const s = buildSections(all, "  ");
    expect(s.map((x) => [x.group, x.items.length])).toEqual([
      ["actions", 1],
      ["pages", 1],
      ["sites", 5],
      ["workers", 5],
    ]);
  });

  it("filters all groups and drops empty ones", () => {
    const s = buildSections(all, "worker 3");
    expect(s.map((x) => x.group)).toEqual(["workers"]);
    expect(s[0].items.map((i) => i.id)).toEqual(["w3"]);
  });

  it("ranks prefix matches first and keeps order on ties", () => {
    const s = buildSections(
      [item("1", "sites", "Centro Norte"), item("2", "sites", "Concentro"), item("3", "sites", "Centro Sul")],
      "centro",
    );
    expect(s[0].items.map((i) => i.id)).toEqual(["1", "3", "2"]);
  });

  it("flatten follows display order", () => {
    expect(flatten(buildSections(all, "")).map((i) => i.id)[0]).toBe("a");
  });
});

describe("moveIndex", () => {
  it("wraps both ways", () => {
    expect(moveIndex(2, 1, 3)).toBe(0);
    expect(moveIndex(0, -1, 3)).toBe(2);
  });
  it("is -1 for an empty list", () => {
    expect(moveIndex(0, 1, 0)).toBe(-1);
  });
});

describe("helpers", () => {
  it("monthOf", () => expect(monthOf("2026-11-28")).toBe("2026-11"));
  it("isEditableTarget", () => {
    expect(isEditableTarget({ tagName: "input" })).toBe(true);
    expect(isEditableTarget({ tagName: "DIV", isContentEditable: true })).toBe(true);
    expect(isEditableTarget({ tagName: "BUTTON" })).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });
});
