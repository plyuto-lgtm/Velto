import { describe, expect, it } from "vitest";

import { absenceActorKey, absenceReasons, isAbsenceReason, isOfferStatus, offerStatuses } from "./labels";

describe("cover labels", () => {
  it("lists every reason and status", () => {
    expect(absenceReasons).toEqual(["sick", "family", "transport", "other"]);
    expect(offerStatuses).toEqual(["pending", "accepted", "declined", "too_late"]);
  });

  it("recognises known keys only", () => {
    expect(isAbsenceReason("sick")).toBe(true);
    expect(isAbsenceReason("weird")).toBe(false);
    expect(isOfferStatus("too_late")).toBe(true);
    expect(isOfferStatus("weird")).toBe(false);
  });

  it("names who recorded the absence", () => {
    expect(absenceActorKey("worker:w1")).toBe("worker");
    expect(absenceActorKey("owner:u1")).toBe("owner");
    expect(absenceActorKey("system")).toBeNull();
  });
});
