import { beforeEach, describe, expect, it } from "vitest";

import { resetStore, store } from "../mock-store";
import { reportAbsence } from "./cover";
import { getWeek, publishWeek } from "./schedule";
import { todayBoard } from "./today";
import {
  addEvent,
  correctEvent,
  effectiveEvents,
  eventHistory,
  monthRange,
  monthSummary,
  roundQuarter,
  timeRecords,
} from "./time-records";
import { scanAtSite, workedHours } from "./worker-app";

const C = "company-demo";
const MON = "2026-11-30";
const at = (s: string) => Date.parse(s);

beforeEach(() => resetStore());

async function workMonday(inAt = "2026-11-30T07:05:00Z", outAt = "2026-11-30T10:02:00Z") {
  await getWeek(C, MON);
  await publishWeek(C, MON);
  await scanAtSite(C, "worker-1", "site-1", null, at(inAt));
  if (outAt) await scanAtSite(C, "worker-1", "site-1", null, at(outAt));
}

describe("time records", () => {
  it("pairs in and out, links the shift and rounds to 15 minutes", async () => {
    await workMonday();
    const [r] = await timeRecords(C, { from: MON, to: MON });
    expect(r).toMatchObject({ workerId: "worker-1", date: MON, plannedHours: 3, flags: [] });
    expect(r!.hours).toBeCloseTo(2.95, 2);
    expect(r!.roundedHours).toBe(3);
    expect(roundQuarter(2.12)).toBe(2);
    expect(roundQuarter(2.13)).toBe(2.25);
  });

  it("flags a missing check-out, then an owner-added out fixes it and is marked edited", async () => {
    await workMonday("2026-11-30T07:00:00Z", "");
    let [r] = await timeRecords(C, { from: MON, to: MON });
    expect(r!.flags).toContain("missing_out");
    await addEvent(
      C,
      {
        workerId: "worker-1",
        siteId: "site-1",
        shiftId: r!.shiftId,
        type: "out",
        date: MON,
        time: "10:00",
        reason: "Esqueceu-se",
      },
      "owner:u",
    );
    [r] = await timeRecords(C, { from: MON, to: MON });
    expect(r!.flags).toEqual(["edited"]);
    expect(r!.roundedHours).toBe(3);
  });

  it("corrections add events and never change the original", async () => {
    await workMonday();
    const before = structuredClone(store().clockEvents);
    const original = before.find((e) => e.type === "in")!;
    await correctEvent(
      C,
      original.id,
      { date: MON, time: "07:00", reason: "Leitor QR avariado" },
      "owner:u",
      at("2026-11-30T12:00:00Z"),
    );
    await correctEvent(
      C,
      original.id,
      { date: MON, time: "06:55", reason: "Confirmado com o cliente" },
      "owner:u",
      at("2026-11-30T12:01:00Z"),
    );
    // Originals untouched; two new rows.
    expect(store().clockEvents.slice(0, before.length)).toEqual(before);
    expect(store().clockEvents).toHaveLength(before.length + 2);
    const effectiveIn = effectiveEvents(C, "worker-1").find((e) => e.type === "in")!;
    expect(effectiveIn.effectiveTime).toBe("2026-11-30T06:55:00.000Z");
    const history = await eventHistory(C, original.id);
    expect(history.map((e) => e.reason)).toEqual([null, "Leitor QR avariado", "Confirmado com o cliente"]);
    const [r] = await timeRecords(C, { from: MON, to: MON });
    expect(r!.inId).toBe(original.id);
    expect(r!.flags).toContain("edited");
    // The worker's own hours page sees the correction too.
    expect((await workedHours(C, "worker-1"))[0]!.in).toBe("2026-11-30T06:55:00.000Z");
  });

  it("refuses corrections across companies or of a correction", async () => {
    await workMonday();
    const original = store().clockEvents[0]!;
    await expect(correctEvent("other", original.id, { date: MON, time: "07:00", reason: "x" }, "o")).rejects.toThrow(
      "event_not_found",
    );
    const fix = await correctEvent(C, original.id, { date: MON, time: "07:00", reason: "xyz" }, "o");
    await expect(correctEvent(C, fix.id, { date: MON, time: "07:00", reason: "xyz" }, "o")).rejects.toThrow(
      "event_not_found",
    );
    await expect(
      addEvent(
        "other",
        { workerId: "worker-1", siteId: "site-1", shiftId: null, type: "in", date: MON, time: "07:00", reason: "xyz" },
        "o",
      ),
    ).rejects.toThrow("worker_not_found");
  });
});

describe("month summary", () => {
  it("covers the calendar month", () => {
    expect(monthRange("2026-12")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(monthRange("2027-02")).toEqual({ from: "2027-02-01", to: "2027-02-28" });
  });

  it("sums planned, worked, absences and records to review", async () => {
    await workMonday();
    const { shifts } = await getWeek(C, MON);
    const wed = shifts.find((x) => x.workerId === "worker-1" && x.date === "2026-12-02")!;
    await reportAbsence(
      C,
      { workerId: "worker-1", shiftId: wed.id, reason: "sick", note: null, actor: "x" },
      at("2026-11-29T12:00:00Z"),
    );
    const nov = await monthSummary(C, "2026-11");
    const w1 = nov.find((r) => r.workerId === "worker-1")!;
    expect(w1).toMatchObject({ plannedHours: 3, workedHours: 3, absences: 0, toReview: 0 });
    const dec = (await monthSummary(C, "2026-12")).find((r) => r.workerId === "worker-1")!;
    // Fri 4 Dec only (Wed became uncovered); Wednesday's absence counts.
    expect(dec).toMatchObject({ plannedHours: 3, absences: 1, workedHours: 0 });
  });
});

describe("today board", () => {
  it("puts late first and tracks check-in and out", async () => {
    await getWeek(C, MON);
    await publishWeek(C, MON);
    // 07:20 Lisbon on Monday: worker-1's 07:00 shift has no check-in → late by 20 min.
    let board = await todayBoard(C, at("2026-11-30T07:20:00Z"));
    expect(board.date).toBe(MON);
    expect(board.items[0]).toMatchObject({ status: "late", lateMin: 20 });
    await scanAtSite(C, "worker-1", "site-1", null, at("2026-11-30T07:21:00Z"));
    board = await todayBoard(C, at("2026-11-30T07:30:00Z"));
    expect(board.items[0]).toMatchObject({ status: "in", lateMin: 21 });
    await scanAtSite(C, "worker-1", "site-1", null, at("2026-11-30T10:00:00Z"));
    board = await todayBoard(C, at("2026-11-30T10:05:00Z"));
    expect(board.counts).toMatchObject({ done: 1, late: 0 });
  });

  it("shows upcoming inside the threshold and uncovered shifts", async () => {
    const { shifts } = await getWeek(C, MON);
    await publishWeek(C, MON);
    let board = await todayBoard(C, at("2026-11-30T07:05:00Z"));
    expect(board.items[0]!.status).toBe("upcoming");
    const mon = shifts.find((x) => x.date === MON)!;
    await reportAbsence(
      C,
      { workerId: "worker-1", shiftId: mon.id, reason: "sick", note: null, actor: "x" },
      at("2026-11-30T06:00:00Z"),
    );
    board = await todayBoard(C, at("2026-11-30T07:05:00Z"));
    expect(board.items[0]).toMatchObject({ status: "uncovered" });
    expect(board.items[0]!.absence?.reason).toBe("sick");
  });
});
