import { describe, expect, it } from "vitest";

import { absenceActorLabel, absenceReasonLabel, labelOf, offerStatusLabel } from "./labels";

describe("cover labels", () => {
  it("labels every reason and status", () => {
    expect(Object.values(absenceReasonLabel)).toEqual(["Doente", "Família", "Transporte", "Outro"]);
    expect(offerStatusLabel.too_late).toBe("Tarde demais");
    expect(offerStatusLabel.pending).toBe("Pendente");
  });

  it("falls back to the raw key", () => {
    expect(labelOf(absenceReasonLabel, "sick")).toBe("Doente");
    expect(labelOf(absenceReasonLabel, "weird")).toBe("weird");
  });

  it("names who recorded the absence", () => {
    expect(absenceActorLabel("worker:w1")).toBe("Pelo trabalhador");
    expect(absenceActorLabel("owner:u1")).toBe("Pelo escritório");
    expect(absenceActorLabel("system")).toBe("");
  });
});
