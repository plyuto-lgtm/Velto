import { beforeEach, describe, expect, it } from "vitest";

import { resetStore, store } from "../mock-store";
import {
  cancelShift,
  copyWeek,
  createShift,
  endRule,
  getWeek,
  isUnpublished,
  listShiftsBetween,
  moveShift,
  publishWeek,
  updateShift,
} from "./schedule";

const C = "company-demo";
const MON = "2026-03-02"; // a Monday; seed rules give 3 + 2 = 5 shifts per full week

const input = (over: Partial<Parameters<typeof createShift>[1]> = {}) => ({
  siteId: "site-1",
  workerId: "worker-1",
  date: MON,
  start: "12:00",
  end: "14:00",
  note: null,
  ...over,
});

beforeEach(() => {
  resetStore();
});

describe("getWeek", () => {
  it("materializes rule shifts once", async () => {
    const a = await getWeek(C, MON);
    const b = await getWeek(C, MON);
    expect(a.shifts).toHaveLength(5);
    expect(b.shifts).toHaveLength(5);
    expect(store().shifts).toHaveLength(5);
    expect(a.shifts.every((s) => s.ruleId !== null)).toBe(true);
  });

  it("sorts by date then start", async () => {
    const { shifts } = await getWeek(C, MON);
    expect(shifts.map((s) => s.date)).toEqual([...shifts.map((s) => s.date)].sort());
  });

  it("only generates within validFrom and validTo", async () => {
    // rule-1 starts Thu 2026-01-01 -> week of 2025-12-29 has only its Friday; rule-2 only Thursday
    const early = await getWeek(C, "2025-12-29");
    expect(early.shifts.map((s) => s.date)).toEqual(["2026-01-01", "2026-01-02"]);

    store().rules.find((r) => r.id === "rule-1")!.validTo = "2026-03-03";
    const w = await getWeek(C, MON);
    expect(w.shifts.filter((s) => s.ruleId === "rule-1").map((s) => s.date)).toEqual(["2026-03-02"]);
    expect(w.shifts.filter((s) => s.ruleId === "rule-2")).toHaveLength(2);
  });
});

describe("createShift", () => {
  it("creates a plain shift without a rule", async () => {
    const rulesBefore = store().rules.length;
    const s = await createShift(C, input());
    expect(s.ruleId).toBeNull();
    expect(s.publishedAt).toBeNull();
    expect(s.startsAt).toBe("2026-03-02T12:00:00.000Z");
    expect(store().rules).toHaveLength(rulesBefore);
  });

  it("with repeat creates a rule and the other weekdays of that week", async () => {
    store().rules = [];
    const s = await createShift(C, input({ siteId: "site-2", workerId: "worker-2" }), {
      weekdays: [1, 3, 5],
      until: null,
    });
    expect(store().rules).toHaveLength(1);
    expect(s.ruleId).toBe(store().rules[0]!.id);
    const { shifts } = await getWeek(C, MON);
    expect(shifts.map((x) => x.date)).toEqual(["2026-03-02", "2026-03-04", "2026-03-06"]);
    expect(shifts.every((x) => x.ruleId === s.ruleId)).toBe(true);
  });

  it("ends the next day when crossing midnight", async () => {
    const s = await createShift(C, input({ start: "22:00", end: "02:00" }));
    expect(s.date).toBe("2026-03-02");
    expect(s.endsAt).toBe("2026-03-03T02:00:00.000Z");
  });

  it("rejects unknown site or worker", async () => {
    await expect(createShift(C, input({ siteId: "nope" }))).rejects.toThrow("site_not_found");
    await expect(createShift(C, input({ workerId: "nope" }))).rejects.toThrow("worker_not_found");
  });
});

describe("updateShift", () => {
  it("keeps the ruleId and is not duplicated on the next getWeek", async () => {
    const { shifts } = await getWeek(C, MON);
    const target = shifts[0]!;
    const updated = await updateShift(C, target.id, input({ date: target.date, start: "08:00", end: "09:30" }));
    expect(updated.ruleId).toBe(target.ruleId);
    const again = await getWeek(C, MON);
    expect(again.shifts).toHaveLength(5);
    expect(again.shifts.find((s) => s.id === target.id)?.start).toBe("08:00");
  });
});

describe("moveShift", () => {
  it("moves to another date and worker", async () => {
    const s = await createShift(C, input());
    const moved = await moveShift(C, s.id, { date: "2026-03-04", workerId: "worker-2" });
    expect(moved.date).toBe("2026-03-04");
    expect(moved.workerId).toBe("worker-2");
    expect(moved.startsAt).toBe("2026-03-04T12:00:00.000Z");
  });

  it("moves to the uncovered row with null", async () => {
    const s = await createShift(C, input());
    const moved = await moveShift(C, s.id, { date: MON, workerId: null });
    expect(moved.workerId).toBeNull();
  });
});

describe("cancelShift", () => {
  it("removes a never-published plain shift", async () => {
    const s = await createShift(C, input());
    await cancelShift(C, s.id);
    expect(store().shifts.find((x) => x.id === s.id)).toBeUndefined();
  });

  it("keeps a published shift as cancelled and lists it as cancelledUnpublished", async () => {
    const s = await createShift(C, input());
    await publishWeek(C, MON);
    await cancelShift(C, s.id);
    const week = await getWeek(C, MON);
    expect(week.shifts.find((x) => x.id === s.id)).toBeUndefined();
    expect(week.cancelledUnpublished.map((x) => x.id)).toEqual([s.id]);
    expect(store().shifts.find((x) => x.id === s.id)?.cancelledAt).not.toBeNull();
  });
});

describe("endRule", () => {
  it("stops future occurrences and keeps earlier ones", async () => {
    await getWeek(C, MON);
    await endRule(C, "rule-1", "2026-03-04");
    const w = await getWeek(C, MON);
    expect(w.shifts.filter((s) => s.ruleId === "rule-1").map((s) => s.date)).toEqual(["2026-03-02"]);
    const next = await getWeek(C, "2026-03-09");
    expect(next.shifts.filter((s) => s.ruleId === "rule-1")).toHaveLength(0);
    expect(next.shifts.filter((s) => s.ruleId === "rule-2")).toHaveLength(2);
  });

  it("throws for an unknown rule", async () => {
    await expect(endRule(C, "nope", MON)).rejects.toThrow("rule_not_found");
  });
});

describe("publishWeek", () => {
  it("publishes everything and flags edits afterwards", async () => {
    const before = await getWeek(C, MON);
    expect(before.publishedAt).toBeNull();
    expect(before.shifts.every(isUnpublished)).toBe(true);

    const { changed } = await publishWeek(C, MON);
    expect(changed).toBe(5);
    const after = await getWeek(C, MON);
    expect(after.publishedAt).not.toBeNull();
    expect(after.shifts.every((s) => s.publishedAt !== null)).toBe(true);
    expect(after.shifts.some(isUnpublished)).toBe(false);

    const target = after.shifts[0]!;
    await updateShift(C, target.id, input({ date: target.date, start: "06:00", end: "09:00" }));
    const edited = await getWeek(C, MON);
    expect(isUnpublished(edited.shifts.find((s) => s.id === target.id)!)).toBe(true);
    expect(edited.shifts.filter(isUnpublished)).toHaveLength(1);
  });
});

describe("company isolation", () => {
  it("shows nothing to another company and refuses to modify", async () => {
    const mine = await getWeek(C, MON);
    const other = await getWeek("company-other", MON);
    expect(other.shifts).toEqual([]);
    const id = mine.shifts[0]!.id;
    await expect(updateShift("company-other", id, input())).rejects.toThrow("shift_not_found");
    await expect(moveShift("company-other", id, { date: MON })).rejects.toThrow("shift_not_found");
    await expect(cancelShift("company-other", id)).rejects.toThrow("shift_not_found");
    await expect(endRule("company-other", "rule-1", MON)).rejects.toThrow("rule_not_found");
    expect(await listShiftsBetween("company-other", MON, "2026-03-22")).toEqual([]);
  });
});

describe("copyWeek", () => {
  it("copies only non-rule shifts, +7 days", async () => {
    const plain = await createShift(C, input({ date: "2026-03-04", note: "Extra" }));
    const { copied } = await copyWeek(C, MON);
    expect(copied).toBe(1);
    const copies = store().shifts.filter((s) => s.date === "2026-03-11" && s.ruleId === null);
    expect(copies).toHaveLength(1);
    expect(copies[0]).toMatchObject({ siteId: plain.siteId, workerId: plain.workerId, start: "12:00", note: "Extra" });
  });
});

describe("listShiftsBetween", () => {
  it("spans several weeks", async () => {
    const all = await listShiftsBetween(C, MON, "2026-03-22");
    expect(all).toHaveLength(15);
    const part = await listShiftsBetween(C, "2026-03-04", "2026-03-10");
    expect(part.map((s) => s.date).sort()).toEqual([
      "2026-03-04",
      "2026-03-05",
      "2026-03-06",
      "2026-03-09",
      "2026-03-10",
    ]);
  });
});
