import { describe, expect, it } from "vitest";

import { activeStep, firstOpenStep, importKindFor, nextStep, stepForKind, stepsDone } from "./steps";

const empty = { sites: 0, workers: 0, rules: 0, invitesPending: 0 };

describe("setup steps", () => {
  it("marks steps done from progress", () => {
    const d = stepsDone("Acme", { sites: 1, workers: 2, rules: 0, invitesPending: 2 });
    expect(d).toEqual({ empresa: true, locais: true, trabalhadores: true, horario: false, convites: false });
  });

  it("invites need workers and none pending", () => {
    expect(stepsDone("", empty).convites).toBe(false);
    expect(stepsDone("", empty).empresa).toBe(false);
    expect(stepsDone("x", { ...empty, workers: 1 }).convites).toBe(true);
  });

  it("picks the first open step", () => {
    expect(firstOpenStep(stepsDone("", empty))).toBe("empresa");
    expect(firstOpenStep(stepsDone("A", empty))).toBe("locais");
    expect(firstOpenStep(stepsDone("A", { sites: 1, workers: 1, rules: 1, invitesPending: 0 }))).toBe("convites");
  });

  it("honours a valid ?step and ignores junk", () => {
    const d = stepsDone("A", empty);
    expect(activeStep("trabalhadores", d)).toBe("trabalhadores");
    expect(activeStep("nope", d)).toBe("locais");
    expect(activeStep(undefined, d)).toBe("locais");
  });

  it("finds the next step", () => {
    expect(nextStep("empresa")).toBe("locais");
    expect(nextStep("convites")).toBeNull();
  });

  it("maps import steps to import kinds", () => {
    expect(importKindFor("trabalhadores")).toBe("workers");
    expect(importKindFor("convites")).toBeNull();
    expect(stepForKind("schedule")).toBe("horario");
  });
});
