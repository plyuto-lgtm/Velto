import { beforeEach, describe, expect, it } from "vitest";

import { mockProvider, setProvider } from "../messaging/provider";
import { resetStore, store } from "../mock-store";
import { answerOffer, listAbsences, openCover, reportAbsence, sendOffers, suggestReplacements } from "./cover";
import { listMessages } from "./messages";
import { getWeek, isUnpublished, publishWeek } from "./schedule";

const C = "company-demo";
const MON = "2026-11-30";
const NOW = Date.parse("2026-11-28T14:00:00Z");

async function mondayShift() {
  const { shifts } = await getWeek(C, MON);
  await publishWeek(C, MON);
  return shifts.find((x) => x.workerId === "worker-1" && x.date === MON)!;
}

function tokenFrom(workerId: string): string {
  const m = store()
    .messages.filter((x) => x.workerId === workerId && x.kind === "replacement_offer")
    .at(-1)!;
  return m.body.match(/\/w\/offer\/([\w-]+)/)![1]!;
}

beforeEach(() => {
  resetStore();
  setProvider(mockProvider);
});

describe("absence", () => {
  it("leaves the shift uncovered and still published", async () => {
    const shift = await mondayShift();
    await reportAbsence(
      C,
      { workerId: "worker-1", shiftId: shift.id, reason: "sick", note: null, actor: "worker:worker-1" },
      NOW,
    );
    expect(shift.workerId).toBeNull();
    expect(isUnpublished(shift)).toBe(false);
    expect(await listAbsences(C, { workerId: "worker-1" })).toHaveLength(1);
    expect((await openCover(C, NOW)).map((x) => x.shift.id)).toContain(shift.id);
  });

  it("refuses someone else's shift, another company, and a finished shift", async () => {
    const shift = await mondayShift();
    const base = { shiftId: shift.id, reason: "sick" as const, note: null, actor: "x" };
    await expect(reportAbsence(C, { ...base, workerId: "worker-2" }, NOW)).rejects.toThrow("shift_not_found");
    await expect(reportAbsence("other", { ...base, workerId: "worker-1" }, NOW)).rejects.toThrow("shift_not_found");
    await expect(reportAbsence(C, { ...base, workerId: "worker-1" }, Date.parse(shift.endsAt))).rejects.toThrow(
      "shift_over",
    );
  });
});

describe("suggestions", () => {
  it("excludes the absent worker and ranks the rest", async () => {
    const shift = await mondayShift();
    await reportAbsence(C, { workerId: "worker-1", shiftId: shift.id, reason: "sick", note: null, actor: "x" }, NOW);
    const s = await suggestReplacements(C, shift.id);
    expect(s.map((x) => x.worker.id)).toEqual(["worker-2"]);
    expect(s[0]).toMatchObject({ availableThatDay: true, underContract: true, weekHours: 8 });
  });

  it("drops workers with an overlapping shift", async () => {
    const { shifts } = await getWeek(C, MON);
    const tue = shifts.find((x) => x.workerId === "worker-2" && x.date === "2026-12-01")!;
    tue.workerId = null; // uncovered Tue 18–22; worker-2 has nothing else at that time
    const ids = (await suggestReplacements(C, tue.id)).map((x) => x.worker.id);
    expect(ids).toContain("worker-1");
    const thu = shifts.find((x) => x.workerId === "worker-2" && x.date === "2026-12-03")!;
    Object.assign(thu, { date: tue.date, startsAt: tue.startsAt, endsAt: tue.endsAt });
    expect((await suggestReplacements(C, tue.id)).map((x) => x.worker.id)).not.toContain("worker-2");
  });
});

describe("offers", () => {
  async function uncovered() {
    const shift = await mondayShift();
    await reportAbsence(C, { workerId: "worker-1", shiftId: shift.id, reason: "sick", note: null, actor: "x" }, NOW);
    return shift;
  }

  it("first yes wins, the others hear it is covered", async () => {
    const shift = await uncovered();
    // A third worker to compete with worker-2.
    store().workers.push({ ...store().workers[1]!, id: "worker-3", phone: "+351900000003", channel: "whatsapp" });
    expect(await sendOffers(C, shift.id, ["worker-2", "worker-3"], NOW)).toBe(2);
    const t2 = tokenFrom("worker-2");
    const t3 = tokenFrom("worker-3");
    expect((await answerOffer(t3, true, NOW + 1000)).status).toBe("accepted");
    expect(shift.workerId).toBe("worker-3");
    expect(isUnpublished(shift)).toBe(false);
    expect((await answerOffer(t2, true, NOW + 2000)).status).toBe("too_late");
    expect(shift.workerId).toBe("worker-3");
    const taken = (await listMessages(C, { workerId: "worker-2" })).filter((m) => m.kind === "replacement_taken");
    expect(taken).toHaveLength(1);
  });

  it("a no leaves the shift open, and answering twice changes nothing", async () => {
    const shift = await uncovered();
    await sendOffers(C, shift.id, ["worker-2"], NOW);
    const t = tokenFrom("worker-2");
    expect((await answerOffer(t, false, NOW)).status).toBe("declined");
    expect((await answerOffer(t, true, NOW)).status).toBe("declined");
    expect(shift.workerId).toBeNull();
  });

  it("offers skip quiet hours only for opted-in workers", async () => {
    const shift = await uncovered();
    const night = Date.parse("2026-11-28T23:00:00Z");
    store().workers.push({ ...store().workers[1]!, id: "worker-3", phone: "+351900000003", replacementOptIn: true });
    await sendOffers(C, shift.id, ["worker-2", "worker-3"], night);
    const [m2] = await listMessages(C, { workerId: "worker-2" });
    const [m3] = await listMessages(C, { workerId: "worker-3" });
    expect(m2!.status).toBe("queued");
    expect(m3!.status).toBe("sent");
  });

  it("does not offer a covered shift or reuse a pending offer", async () => {
    const shift = await uncovered();
    expect(await sendOffers(C, shift.id, ["worker-2"], NOW)).toBe(1);
    expect(await sendOffers(C, shift.id, ["worker-2"], NOW)).toBe(0);
    await answerOffer(tokenFrom("worker-2"), true, NOW);
    await expect(sendOffers(C, shift.id, ["worker-2"], NOW)).rejects.toThrow("shift_covered");
  });

  it("rejects unknown tokens and other companies' workers", async () => {
    const shift = await uncovered();
    await expect(answerOffer("x".repeat(43), true)).rejects.toThrow("offer_invalid");
    await expect(sendOffers("other", shift.id, ["worker-2"], NOW)).rejects.toThrow("shift_not_found");
  });
});
