import { beforeEach, describe, expect, it } from "vitest";

import { resetStore, store } from "../mock-store";
import { deliverDue, enqueueMessage, listMessages } from "../repo/messages";
import { cancelShift, getWeek, moveShift, publishWeek, updateShift } from "../repo/schedule";
import { notifyPublished, queueReminders, runMessaging } from "./notify";
import { mockProvider, setProvider } from "./provider";

const C = "company-demo";
const MON = "2026-11-30";
// 14:00 Lisbon on Saturday 28 Nov: outside quiet hours (21:00–08:00).
const DAY = Date.parse("2026-11-28T14:00:00Z");

async function publish(now = DAY) {
  return notifyPublished(C, await publishWeek(C, MON), now);
}

beforeEach(() => {
  resetStore();
  setProvider(mockProvider);
});

describe("publish messages", () => {
  it("sends one schedule message per worker with all their shifts", async () => {
    await getWeek(C, MON);
    expect(await publish()).toBe(2);
    const w1 = await listMessages(C, { workerId: "worker-1" });
    expect(w1).toHaveLength(1);
    expect(w1[0]!.kind).toBe("schedule_published");
    expect(w1[0]!.status).toBe("sent");
    expect(w1[0]!.channel).toBe("whatsapp");
    expect(w1[0]!.body.split("\n").filter((l) => l.startsWith("•"))).toHaveLength(3);
    const w2 = await listMessages(C, { workerId: "worker-2" });
    expect(w2[0]!.channel).toBe("sms");
    expect(w2[0]!.body).toContain("Your schedule is ready");
  });

  it("tells only the affected workers about changes, including the one who lost a shift", async () => {
    const { shifts } = await getWeek(C, MON);
    await publish();
    const monday = shifts.find((x) => x.workerId === "worker-1" && x.date === MON)!;
    await moveShift(C, monday.id, { date: MON, workerId: "worker-2" });
    expect(await publish()).toBe(2);
    const [w1] = await listMessages(C, { workerId: "worker-1" });
    const [w2] = await listMessages(C, { workerId: "worker-2" });
    expect(w1!.kind).toBe("schedule_changed");
    expect(w1!.body).toContain("cancelado");
    expect(w2!.body).toContain("Your schedule changed");
    expect(w2!.body).toContain("07:00");
  });

  it("tells the worker about a cancelled published shift, and nobody about an unpublished one", async () => {
    const { shifts } = await getWeek(C, MON);
    await publish();
    const wed = shifts.find((x) => x.workerId === "worker-1" && x.date === "2026-12-02")!;
    await cancelShift(C, wed.id);
    expect(await publish()).toBe(1);
    const [m] = await listMessages(C, { workerId: "worker-1" });
    expect(m!.body).toContain("cancelado");
  });

  it("sends nothing when nothing changed", async () => {
    await getWeek(C, MON);
    await publish();
    expect(await publish()).toBe(0);
  });

  it("an edited time reaches the same worker", async () => {
    const { shifts } = await getWeek(C, MON);
    await publish();
    const x = shifts.find((s) => s.workerId === "worker-1" && s.date === MON)!;
    await updateShift(C, x.id, {
      siteId: x.siteId,
      workerId: x.workerId,
      date: x.date,
      start: "08:00",
      end: "11:00",
      note: null,
    });
    await publish();
    const [m] = await listMessages(C, { workerId: "worker-1" });
    expect(m!.body).toContain("08:00–11:00");
    expect(m!.body).not.toContain("cancelado");
  });
});

describe("quiet hours", () => {
  const NIGHT = Date.parse("2026-11-28T22:00:00Z");

  it("holds messages until the window ends", async () => {
    const m = await enqueueMessage(C, "worker-1", { kind: "invite", firstName: "T", url: "u" }, { now: NIGHT });
    expect(m.sendAfter).toBe("2026-11-29T08:00:00.000Z");
    expect((await deliverDue(C, NIGHT)).sent).toBe(0);
    expect((await deliverDue(C, Date.parse("2026-11-29T08:00:00Z"))).sent).toBe(1);
  });

  it("lets urgent offers through only for opted-in workers", async () => {
    const line = { date: MON, start: "07:00", end: "10:00", siteName: "X" };
    const a = await enqueueMessage(
      C,
      "worker-1",
      { kind: "replacement_offer", line, url: "u" },
      { now: NIGHT, urgent: true },
    );
    const b = await enqueueMessage(
      C,
      "worker-2",
      { kind: "replacement_offer", line, url: "u" },
      { now: NIGHT, urgent: true },
    );
    expect(Date.parse(a.sendAfter)).toBe(NIGHT);
    expect(Date.parse(b.sendAfter)).toBeGreaterThan(NIGHT);
  });
});

describe("delivery", () => {
  it("falls back to SMS when WhatsApp fails", async () => {
    setProvider({
      async send(channel) {
        if (channel === "whatsapp") throw new Error("wa_down");
        return { providerId: "p1" };
      },
    });
    await enqueueMessage(C, "worker-1", { kind: "invite", firstName: "T", url: "u" }, { now: DAY });
    await deliverDue(C, DAY);
    const [m] = await listMessages(C);
    expect(m).toMatchObject({ status: "sent", channel: "sms", providerId: "p1" });
  });

  it("records a failure without fallback when the company turned it off", async () => {
    store().settings[0]!.smsFallback = false;
    setProvider({
      async send() {
        throw new Error("wa_down");
      },
    });
    await enqueueMessage(C, "worker-1", { kind: "invite", firstName: "T", url: "u" }, { now: DAY });
    expect(await deliverDue(C, DAY)).toEqual({ sent: 0, failed: 1 });
    const [m] = await listMessages(C);
    expect(m).toMatchObject({ status: "failed", channel: "whatsapp", error: "wa_down" });
  });

  it("keeps companies apart", async () => {
    await enqueueMessage(C, "worker-1", { kind: "invite", firstName: "T", url: "u" }, { now: DAY });
    expect(await listMessages("other-company")).toHaveLength(0);
    await expect(
      enqueueMessage("other-company", "worker-1", { kind: "invite", firstName: "T", url: "u" }),
    ).rejects.toThrow("worker_not_found");
  });
});

describe("reminders", () => {
  // Sunday 29 Nov; worker-1 works Monday 30 Nov 07:00.
  const BEFORE = Date.parse("2026-11-29T17:00:00Z");
  const AFTER = Date.parse("2026-11-29T18:05:00Z");

  it("waits for the reminder time, then sends one per worker per day", async () => {
    await getWeek(C, MON);
    await publish();
    expect(await queueReminders(C, BEFORE)).toBe(0);
    expect(await queueReminders(C, AFTER)).toBe(1);
    expect(await queueReminders(C, AFTER + 60_000)).toBe(0);
    const r = await runMessaging(AFTER + 120_000);
    expect(r.reminders).toBe(0);
    const reminders = (await listMessages(C)).filter((m) => m.kind === "shift_reminder");
    expect(reminders).toHaveLength(1);
    expect(reminders[0]).toMatchObject({ workerId: "worker-1", status: "sent" });
    expect(reminders[0]!.body).toContain("Amanhã: seg 30/11 07:00–10:00");
  });

  it("skips unpublished shifts", async () => {
    await getWeek(C, MON);
    expect(await queueReminders(C, AFTER)).toBe(0);
  });
});
