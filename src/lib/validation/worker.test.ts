import { describe, expect, it } from "vitest";

import { phoneSchema, workerInput } from "./worker";

describe("phoneSchema", () => {
  it("normalises a national mobile number", () => {
    expect(phoneSchema.parse("912345678")).toBe("+351912345678");
  });
  it("accepts a spaced international number", () => {
    expect(phoneSchema.parse("+351 912 345 678")).toBe("+351912345678");
  });
  it("rejects short numbers", () => {
    expect(phoneSchema.safeParse("123").success).toBe(false);
  });
});

describe("workerInput", () => {
  const base = {
    name: " Teste ",
    phone: "912345678",
    language: "pt-PT",
    contractHoursWeek: "20",
    availability: ["1", "2"],
  };
  it("coerces and trims", () => {
    const r = workerInput.parse(base);
    expect(r).toMatchObject({ name: "Teste", phone: "+351912345678", contractHoursWeek: 20, availability: [1, 2] });
  });
  it("rejects bad weekday and empty name", () => {
    expect(workerInput.safeParse({ ...base, availability: ["8"] }).success).toBe(false);
    expect(workerInput.safeParse({ ...base, name: " " }).success).toBe(false);
  });
});
