import { addDays, DEFAULT_TZ, todayIn, utcToZoned, weekStart } from "@/lib/time";
import { hashToken, newToken } from "@/lib/tokens";

import { newId, store } from "../mock-store";
import type { ClockEvent, Id, Issue, Photo, Shift, Site, TaskCompletion, WorkerLanguage } from "../types";
import { getWeek } from "./schedule";

export const NOTICE_VERSION = "2026-11";
const INVITE_DAYS = 7;
const DEVICE_DAYS = 90;
const DAY_MS = 86_400_000;

const iso = (ms: number) => new Date(ms).toISOString();

// ---------- Invites and devices ----------

/** Creates a fresh join link; older unused links for this worker stop working. Returns the raw token once. */
export async function createInvite(companyId: Id, workerId: Id, now = Date.now()): Promise<string> {
  const s = store();
  const worker = s.workers.find((w) => w.id === workerId && w.companyId === companyId && !w.archivedAt);
  if (!worker) throw new Error("worker_not_found");
  s.invites = s.invites.filter((i) => !(i.workerId === workerId && i.usedAt === null));
  const token = newToken();
  s.invites.push({
    id: newId("invite"),
    companyId,
    workerId,
    tokenHash: hashToken(token),
    expiresAt: iso(now + INVITE_DAYS * DAY_MS),
    usedAt: null,
  });
  if (worker.inviteStatus === "not_sent") worker.inviteStatus = "sent";
  return token;
}

/** Looks up a join link without using it (to show the join screen). */
export async function peekInvite(token: string, now = Date.now()) {
  const s = store();
  const invite = s.invites.find((i) => i.tokenHash === hashToken(token));
  if (!invite || invite.usedAt || Date.parse(invite.expiresAt) < now) return null;
  const worker = s.workers.find((w) => w.id === invite.workerId && !w.archivedAt);
  if (!worker) return null;
  return {
    workerId: worker.id,
    companyId: invite.companyId,
    firstName: worker.name.split(" ")[0] ?? "",
    language: worker.language,
  };
}

/**
 * Uses a join link: records the privacy notice acceptance and the language, and trusts this
 * device for 90 days. Returns the raw device token for the cookie.
 */
export async function acceptInvite(
  token: string,
  language: WorkerLanguage,
  now = Date.now(),
): Promise<{ deviceToken: string; expiresAt: string }> {
  const s = store();
  const invite = s.invites.find((i) => i.tokenHash === hashToken(token));
  if (!invite || invite.usedAt || Date.parse(invite.expiresAt) < now) throw new Error("invite_invalid");
  const worker = s.workers.find((w) => w.id === invite.workerId && !w.archivedAt);
  if (!worker) throw new Error("invite_invalid");
  invite.usedAt = iso(now);
  worker.language = language;
  worker.inviteStatus = "joined";
  s.consents.push({
    id: newId("consent"),
    companyId: invite.companyId,
    workerId: worker.id,
    noticeVersion: NOTICE_VERSION,
    language,
    acceptedAt: iso(now),
  });
  const deviceToken = newToken();
  const expiresAt = iso(now + DEVICE_DAYS * DAY_MS);
  s.deviceSessions.push({
    id: newId("device"),
    companyId: invite.companyId,
    workerId: worker.id,
    tokenHash: hashToken(deviceToken),
    createdAt: iso(now),
    expiresAt,
    lastSeenAt: iso(now),
  });
  return { deviceToken, expiresAt };
}

export async function resolveDevice(deviceToken: string, now = Date.now()) {
  const s = store();
  const session = s.deviceSessions.find((d) => d.tokenHash === hashToken(deviceToken));
  if (!session || Date.parse(session.expiresAt) < now) return null;
  const worker = s.workers.find((w) => w.id === session.workerId && !w.archivedAt);
  if (!worker) return null;
  session.lastSeenAt = iso(now);
  return { workerId: worker.id, companyId: session.companyId, worker };
}

export async function lastSeen(companyId: Id, workerId: Id): Promise<string | null> {
  const times = store()
    .deviceSessions.filter((d) => d.companyId === companyId && d.workerId === workerId)
    .map((d) => d.lastSeenAt)
    .sort();
  return times.at(-1) ?? null;
}

// ---------- Shifts the worker sees ----------

/**
 * Workers only see shifts that were published. Mock limitation: an edit made after publishing
 * shows right away; the real schema keeps the published version separately.
 */
function visible(shift: Shift): boolean {
  return shift.publishedAt !== null && shift.cancelledAt === null;
}

export async function workerShifts(companyId: Id, workerId: Id, from: string, to: string, tz = DEFAULT_TZ) {
  const out: Shift[] = [];
  for (let monday = weekStart(from); monday <= to; monday = addDays(monday, 7)) {
    const { shifts } = await getWeek(companyId, monday, tz);
    out.push(...shifts.filter((x) => x.workerId === workerId && x.date >= from && x.date <= to && visible(x)));
  }
  return out.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export async function siteById(companyId: Id, siteId: Id): Promise<Site | null> {
  return store().sites.find((x) => x.id === siteId && x.companyId === companyId) ?? null;
}

export async function siteByQrToken(qrToken: string): Promise<Site | null> {
  return store().sites.find((x) => x.qrToken === qrToken && !x.archivedAt) ?? null;
}

// ---------- Clock events (append-only) ----------

function appendClockEvent(e: Omit<ClockEvent, "id">): ClockEvent {
  const event = { id: newId("clock"), ...e };
  store().clockEvents.push(event);
  return event;
}

export async function clockEventsFor(companyId: Id, workerId: Id): Promise<ClockEvent[]> {
  return store()
    .clockEvents.filter((e) => e.companyId === companyId && e.workerId === workerId)
    .sort((a, b) => a.serverTime.localeCompare(b.serverTime));
}

/** The worker's open check-in (an "in" not followed by an "out"), if any. */
export async function openCheckIn(companyId: Id, workerId: Id): Promise<ClockEvent | null> {
  const events = (await clockEventsFor(companyId, workerId)).filter((e) => e.corrects === null);
  const last = events.at(-1);
  return last?.type === "in" ? last : null;
}

/**
 * QR scan at a site: checks out if the worker is checked in here, otherwise checks in,
 * linked to today's nearest published shift at this site (or none, flagged for review).
 */
export async function scanAtSite(
  companyId: Id,
  workerId: Id,
  siteId: Id,
  deviceTime: string | null,
  now = Date.now(),
  tz = DEFAULT_TZ,
): Promise<{ event: ClockEvent; shift: Shift | null }> {
  const open = await openCheckIn(companyId, workerId);
  const base = {
    companyId,
    workerId,
    siteId,
    method: "qr" as const,
    deviceTime,
    serverTime: iso(now),
    offline: false,
    corrects: null,
    reason: null,
    actor: `worker:${workerId}`,
  };
  if (open && open.siteId === siteId) {
    const shift = open.shiftId ? (store().shifts.find((x) => x.id === open.shiftId) ?? null) : null;
    return { event: appendClockEvent({ ...base, type: "out", shiftId: open.shiftId }), shift };
  }
  if (open) throw new Error("checked_in_elsewhere");
  const today = todayIn(tz, now);
  const candidates = (await workerShifts(companyId, workerId, addDays(today, -1), today, tz)).filter(
    (x) => x.siteId === siteId && Date.parse(x.endsAt) > now - 2 * 3_600_000,
  );
  const shift =
    candidates.sort((a, b) => Math.abs(Date.parse(a.startsAt) - now) - Math.abs(Date.parse(b.startsAt) - now))[0] ??
    null;
  return { event: appendClockEvent({ ...base, type: "in", shiftId: shift?.id ?? null }), shift };
}

/** Hours from paired in/out events, per local date of the check-in. Uses the latest correction of each event. */
export async function workedHours(companyId: Id, workerId: Id, tz = DEFAULT_TZ) {
  const events = await clockEventsFor(companyId, workerId);
  const corrected = new Map<Id, ClockEvent>();
  for (const e of events) if (e.corrects) corrected.set(e.corrects, e);
  const effective = events.filter((e) => e.corrects === null).map((e) => corrected.get(e.id) ?? e);
  const days: { date: string; siteId: Id; in: string; out: string | null; hours: number }[] = [];
  for (let i = 0; i < effective.length; i++) {
    const e = effective[i]!;
    if (e.type !== "in") continue;
    const next = effective[i + 1];
    const out = next?.type === "out" ? next.serverTime : null;
    days.push({
      date: utcToZoned(e.serverTime, tz).date,
      siteId: e.siteId,
      in: e.serverTime,
      out,
      hours: out ? (Date.parse(out) - Date.parse(e.serverTime)) / 3_600_000 : 0,
    });
  }
  return days;
}

// ---------- Checklist, photos, issues ----------

export async function savePhoto(companyId: Id, mime: Photo["mime"], bytes: Uint8Array): Promise<Id> {
  const photo: Photo = { id: newId("photo"), companyId, mime, bytes, createdAt: new Date().toISOString() };
  store().photos.push(photo);
  return photo.id;
}

export async function getPhoto(companyId: Id, photoId: Id): Promise<Photo | null> {
  return store().photos.find((p) => p.id === photoId && p.companyId === companyId) ?? null;
}

export async function completionsFor(companyId: Id, shiftId: Id): Promise<TaskCompletion[]> {
  return store().taskCompletions.filter((c) => c.companyId === companyId && c.shiftId === shiftId);
}

export async function completeTask(
  companyId: Id,
  workerId: Id,
  shiftId: Id,
  checklistItemId: Id,
  photoId: Id | null,
): Promise<TaskCompletion> {
  const s = store();
  const shift = s.shifts.find((x) => x.id === shiftId && x.companyId === companyId && x.workerId === workerId);
  if (!shift) throw new Error("shift_not_found");
  const item = s.checklistItems.find((i) => i.id === checklistItemId && i.siteId === shift.siteId);
  if (!item) throw new Error("item_not_found");
  if (item.photoRequired && !photoId) throw new Error("photo_required");
  const existing = s.taskCompletions.find((c) => c.shiftId === shiftId && c.checklistItemId === checklistItemId);
  if (existing) return existing;
  const done: TaskCompletion = {
    id: newId("done"),
    companyId,
    shiftId,
    checklistItemId,
    workerId,
    doneAt: new Date().toISOString(),
    photoId,
  };
  s.taskCompletions.push(done);
  return done;
}

export async function reportIssue(
  companyId: Id,
  workerId: Id,
  input: { siteId: Id; shiftId: Id | null; text: string; photoId: Id | null },
): Promise<Issue> {
  if (!(await siteById(companyId, input.siteId))) throw new Error("site_not_found");
  const issue: Issue = {
    id: newId("issue"),
    companyId,
    workerId,
    ...input,
    status: "open",
    createdAt: new Date().toISOString(),
    resolvedAt: null,
  };
  store().issues.push(issue);
  return issue;
}

export async function listIssues(companyId: Id): Promise<Issue[]> {
  return store()
    .issues.filter((i) => i.companyId === companyId)
    .sort((a, b) => (a.status === b.status ? b.createdAt.localeCompare(a.createdAt) : a.status === "open" ? -1 : 1));
}

export async function setIssueStatus(companyId: Id, issueId: Id, status: Issue["status"]): Promise<void> {
  const issue = store().issues.find((i) => i.id === issueId && i.companyId === companyId);
  if (!issue) throw new Error("issue_not_found");
  issue.status = status;
  issue.resolvedAt = status === "resolved" ? new Date().toISOString() : null;
}

export async function workerByCalendarToken(token: string) {
  return store().workers.find((w) => w.calendarToken === token && !w.archivedAt) ?? null;
}
