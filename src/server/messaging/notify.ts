import type { ShiftLine } from "@/lib/message-templates";
import { appUrl } from "@/lib/site-url";
import { addDays, utcToZoned, weekStart } from "@/lib/time";

import { store } from "../mock-store";
import { deliverDue, enqueueMessage } from "../repo/messages";
import { type PublishedChange, getWeek } from "../repo/schedule";
import { getSettings } from "../repo/settings";
import type { Id, Shift } from "../types";

function siteName(siteId: Id): string {
  return store().sites.find((x) => x.id === siteId)?.name ?? "";
}

function toLine(x: Shift, cancelled = false): ShiftLine {
  return { date: x.date, start: x.start, end: x.end, siteName: siteName(x.siteId), cancelled };
}

const byTime = (a: ShiftLine, b: ShiftLine) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start);

/** One message per affected worker after a publish: their new or changed shifts, and shifts taken away. */
export async function notifyPublished(
  companyId: Id,
  { changes, firstPublish }: { changes: PublishedChange[]; firstPublish: boolean },
  now = Date.now(),
): Promise<number> {
  const perWorker = new Map<Id, ShiftLine[]>();
  const add = (workerId: Id, line: ShiftLine) => perWorker.set(workerId, [...(perWorker.get(workerId) ?? []), line]);
  for (const { shift, previousWorkerId } of changes) {
    const cancelled = shift.cancelledAt !== null;
    if (shift.workerId && !cancelled) add(shift.workerId, toLine(shift));
    if (previousWorkerId && (cancelled || previousWorkerId !== shift.workerId)) {
      add(previousWorkerId, toLine(shift, true));
    }
  }
  const workers = store().workers;
  let queued = 0;
  for (const [workerId, lines] of perWorker) {
    if (!workers.some((w) => w.id === workerId && w.companyId === companyId && !w.archivedAt)) continue;
    const kind = firstPublish ? "schedule_published" : "schedule_changed";
    await enqueueMessage(companyId, workerId, { kind, lines: lines.sort(byTime), url: appUrl("/w/week") }, { now });
    queued++;
  }
  await deliverDue(companyId, now);
  return queued;
}

export async function notifyInvite(companyId: Id, workerId: Id, url: string, now = Date.now()): Promise<void> {
  const worker = store().workers.find((w) => w.id === workerId && w.companyId === companyId);
  if (!worker) throw new Error("worker_not_found");
  await enqueueMessage(
    companyId,
    workerId,
    { kind: "invite", firstName: worker.name.split(" ")[0] ?? "", url },
    { now },
  );
  await deliverDue(companyId, now);
}

/**
 * From the company's reminder time on, queues one message per worker for tomorrow's first
 * published shift. Safe to run often: the dedupe key keeps it to one per worker per day.
 */
export async function queueReminders(companyId: Id, now = Date.now()): Promise<number> {
  const settings = await getSettings(companyId);
  const local = utcToZoned(new Date(now).toISOString(), settings.timezone);
  if (local.time < settings.reminderTime) return 0;
  const tomorrow = addDays(local.date, 1);
  const { shifts } = await getWeek(companyId, weekStart(tomorrow), settings.timezone);
  const first = new Map<Id, Shift>();
  for (const x of shifts) {
    if (x.date !== tomorrow || !x.workerId || x.publishedAt === null) continue;
    if (!first.has(x.workerId)) first.set(x.workerId, x);
  }
  let queued = 0;
  for (const [workerId, shift] of first) {
    const key = `reminder:${workerId}:${tomorrow}`;
    if (store().messages.some((m) => m.companyId === companyId && m.dedupeKey === key)) continue;
    await enqueueMessage(
      companyId,
      workerId,
      { kind: "shift_reminder", line: toLine(shift), url: appUrl("/w") },
      { now, dedupeKey: key },
    );
    queued++;
  }
  return queued;
}

/** Cron entry point: reminders, then delivery, for every company. */
export async function runMessaging(now = Date.now()): Promise<{ reminders: number; sent: number; failed: number }> {
  const companies = [...new Set(store().workers.map((w) => w.companyId))];
  const total = { reminders: 0, sent: 0, failed: 0 };
  for (const companyId of companies) {
    total.reminders += await queueReminders(companyId, now);
    const r = await deliverDue(companyId, now);
    total.sent += r.sent;
    total.failed += r.failed;
  }
  return total;
}
