import { beforeEach, describe, expect, it } from "vitest";

import { resetStore, store } from "../mock-store";
import {
  acceptInvite,
  clockEventsFor,
  completeTask,
  createInvite,
  getPhoto,
  listIssues,
  NOTICE_VERSION,
  peekInvite,
  reportIssue,
  resolveDevice,
  savePhoto,
  scanAtSite,
  setIssueStatus,
} from "./worker-app";
import { getWeek, publishWeek } from "./schedule";

const A = "company-demo";
const B = "company-other";
const DAY = 86_400_000;
const T0 = Date.parse("2026-11-30T07:05:00Z"); // Monday, Lisbon = UTC in November
const MONDAY = "2026-11-30";

beforeEach(() => resetStore());

describe("invites", () => {
  it("creates, peeks and accepts an invite with consent", async () => {
    const token = await createInvite(A, "worker-2", T0);
    expect(await peekInvite(token, T0)).toMatchObject({ workerId: "worker-2", companyId: A });
    await acceptInvite(token, "en", T0);
    const s = store();
    expect(s.workers.find((w) => w.id === "worker-2")?.inviteStatus).toBe("joined");
    expect(s.consents).toHaveLength(1);
    expect(s.consents[0]).toMatchObject({ workerId: "worker-2", noticeVersion: NOTICE_VERSION, language: "en" });
  });

  it("is single use", async () => {
    const token = await createInvite(A, "worker-2", T0);
    await acceptInvite(token, "pt-PT", T0);
    await expect(acceptInvite(token, "pt-PT", T0)).rejects.toThrow("invite_invalid");
    expect(await peekInvite(token, T0)).toBeNull();
  });

  it("expires after 7 days", async () => {
    const token = await createInvite(A, "worker-2", T0);
    expect(await peekInvite(token, T0 + 6 * DAY)).not.toBeNull();
    expect(await peekInvite(token, T0 + 8 * DAY)).toBeNull();
    await expect(acceptInvite(token, "pt-PT", T0 + 8 * DAY)).rejects.toThrow("invite_invalid");
  });

  it("a new invite invalidates the old one", async () => {
    const first = await createInvite(A, "worker-2", T0);
    const second = await createInvite(A, "worker-2", T0);
    expect(await peekInvite(first, T0)).toBeNull();
    expect(await peekInvite(second, T0)).not.toBeNull();
  });

  it("rejects a worker of another company", async () => {
    await expect(createInvite(B, "worker-1", T0)).rejects.toThrow("worker_not_found");
  });
});

describe("devices", () => {
  it("resolves a valid device and expires it after 90 days", async () => {
    const token = await createInvite(A, "worker-1", T0);
    const { deviceToken } = await acceptInvite(token, "pt-PT", T0);
    expect(await resolveDevice(deviceToken, T0 + 89 * DAY)).toMatchObject({ workerId: "worker-1", companyId: A });
    expect(await resolveDevice(deviceToken, T0 + 91 * DAY)).toBeNull();
    expect(await resolveDevice("unknown", T0)).toBeNull();
  });
});

describe("scanAtSite", () => {
  it("checks in then out at the same site", async () => {
    const inn = await scanAtSite(A, "worker-1", "site-1", null, T0);
    expect(inn.event.type).toBe("in");
    const out = await scanAtSite(A, "worker-1", "site-1", null, T0 + 3_600_000);
    expect(out.event.type).toBe("out");
    expect(out.event.siteId).toBe("site-1");
  });

  it("refuses a check-in at another site while checked in", async () => {
    await scanAtSite(A, "worker-1", "site-1", null, T0);
    await expect(scanAtSite(A, "worker-1", "site-2", null, T0 + 60_000)).rejects.toThrow("checked_in_elsewhere");
  });

  it("links to today's published shift", async () => {
    await getWeek(A, MONDAY);
    await publishWeek(A, MONDAY);
    const { event, shift } = await scanAtSite(A, "worker-1", "site-1", null, T0);
    expect(shift?.siteId).toBe("site-1");
    expect(shift?.date).toBe(MONDAY);
    expect(event.shiftId).toBe(shift?.id);
  });

  it("does not link unpublished shifts or sites without a shift", async () => {
    await getWeek(A, MONDAY); // generated but not published
    const unpublished = await scanAtSite(A, "worker-1", "site-1", null, T0);
    expect(unpublished.event.shiftId).toBeNull();
    await scanAtSite(A, "worker-1", "site-1", null, T0 + 1000);
    await publishWeek(A, MONDAY);
    const other = await scanAtSite(A, "worker-1", "site-2", null, T0 + 60_000);
    expect(other.event.shiftId).toBeNull();
  });

  it("only appends clock events and never changes earlier ones", async () => {
    await scanAtSite(A, "worker-1", "site-1", null, T0);
    const before = structuredClone(await clockEventsFor(A, "worker-1"));
    await scanAtSite(A, "worker-1", "site-1", null, T0 + 3_600_000);
    const after = await clockEventsFor(A, "worker-1");
    expect(after).toHaveLength(before.length + 1);
    expect(after.slice(0, before.length)).toEqual(before);
  });
});

describe("tasks", () => {
  async function shiftId() {
    const { shifts } = await getWeek(A, MONDAY);
    return shifts.find((x) => x.workerId === "worker-1" && x.siteId === "site-1")!.id;
  }

  it("requires a photo when the item demands one", async () => {
    const sid = await shiftId();
    await expect(completeTask(A, "worker-1", sid, "item-1", null)).rejects.toThrow("photo_required");
    const photoId = await savePhoto(A, "image/jpeg", new Uint8Array([1, 2, 3]));
    const done = await completeTask(A, "worker-1", sid, "item-1", photoId);
    expect(done.photoId).toBe(photoId);
  });

  it("is idempotent", async () => {
    const sid = await shiftId();
    const a = await completeTask(A, "worker-1", sid, "item-2", null);
    const b = await completeTask(A, "worker-1", sid, "item-2", null);
    expect(b.id).toBe(a.id);
    expect(store().taskCompletions).toHaveLength(1);
  });
});

describe("issues", () => {
  const input = { siteId: "site-1", shiftId: null, text: "Torneira a pingar", photoId: null };

  it("reports, lists open first then newest, and changes status", async () => {
    const first = await reportIssue(A, "worker-1", input);
    await new Promise((r) => setTimeout(r, 5));
    const second = await reportIssue(A, "worker-1", { ...input, text: "Lâmpada fundida" });
    expect((await listIssues(A)).map((i) => i.id)).toEqual([second.id, first.id]);

    await setIssueStatus(A, second.id, "resolved");
    const list = await listIssues(A);
    expect(list.map((i) => i.id)).toEqual([first.id, second.id]);
    expect(list[1]).toMatchObject({ status: "resolved" });
    expect(list[1]!.resolvedAt).not.toBeNull();

    await setIssueStatus(A, second.id, "open");
    expect((await listIssues(A)).find((i) => i.id === second.id)?.resolvedAt).toBeNull();
  });

  it("rejects an unknown site", async () => {
    await expect(reportIssue(A, "worker-1", { ...input, siteId: "nope" })).rejects.toThrow("site_not_found");
  });
});

describe("company isolation", () => {
  it("hides photos and issues from other companies", async () => {
    const photoId = await savePhoto(A, "image/png", new Uint8Array([9]));
    const issue = await reportIssue(A, "worker-1", { siteId: "site-1", shiftId: null, text: "x", photoId });
    expect(await getPhoto(A, photoId)).not.toBeNull();
    expect(await getPhoto(B, photoId)).toBeNull();
    expect(await listIssues(B)).toEqual([]);
    await expect(setIssueStatus(B, issue.id, "resolved")).rejects.toThrow("issue_not_found");
  });
});
