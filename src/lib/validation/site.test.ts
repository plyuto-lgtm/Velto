import { describe, expect, it } from "vitest";

import { checklistItemInput, clientInput, isValidNif, siteInput } from "./site";

describe("isValidNif", () => {
  it("accepts a valid NIF", () => expect(isValidNif("501964843")).toBe(true));
  it("rejects a bad check digit", () => expect(isValidNif("123456780")).toBe(false));
  it("rejects wrong length and non-digits", () => {
    expect(isValidNif("50196484")).toBe(false);
    expect(isValidNif("50196484a")).toBe(false);
  });
});

describe("clientInput", () => {
  it("turns an empty nif into null", () => {
    const r = clientInput.parse({ name: " Cliente ", nif: "", contact: "" });
    expect(r).toEqual({ name: "Cliente", nif: null, contact: null });
  });
  it("flags an invalid nif", () => {
    const r = clientInput.safeParse({ name: "X", nif: "123456780" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("invalid_nif");
  });
  it("accepts a valid nif", () => {
    expect(clientInput.parse({ name: "X", nif: "501964843" }).nif).toBe("501964843");
  });
});

describe("siteInput", () => {
  const base = { clientId: "c1", name: "Local", address: "Rua 1", contractHoursMonth: "12.5", accessNotes: "" };

  it("coerces hours from a string and nulls empty notes", () => {
    const r = siteInput.parse(base);
    expect(r.contractHoursMonth).toBe(12.5);
    expect(r.accessNotes).toBeNull();
  });
  it("requires client, name and address", () => {
    for (const key of ["clientId", "name", "address"] as const) {
      expect(siteInput.safeParse({ ...base, [key]: key === "clientId" ? "" : "  " }).success).toBe(false);
    }
  });
  it("rejects negative or excessive hours", () => {
    expect(siteInput.safeParse({ ...base, contractHoursMonth: "-1" }).success).toBe(false);
    expect(siteInput.safeParse({ ...base, contractHoursMonth: "5000" }).success).toBe(false);
  });
});

describe("checklistItemInput", () => {
  it("requires zone and task", () => {
    expect(checklistItemInput.safeParse({ zone: "", task: "x", photoRequired: false }).success).toBe(false);
    expect(checklistItemInput.safeParse({ zone: "WC", task: "x", photoRequired: true }).success).toBe(true);
  });
});
