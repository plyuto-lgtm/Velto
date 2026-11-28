import { type TemplateParams, renderMessage } from "@/lib/message-templates";
import { quietRelease } from "@/lib/quiet-hours";

import { provider } from "../messaging/provider";
import { newId, store } from "../mock-store";
import type { Id, Message } from "../types";
import { getSettings } from "./settings";

const iso = (ms: number) => new Date(ms).toISOString();

export type EnqueueOptions = {
  /** Replacement offers: skip quiet hours, but only for workers who opted in. */
  urgent?: boolean;
  dedupeKey?: string;
  now?: number;
};

/** Adds a message to the outbox. Inside quiet hours it waits until they end (CLAUDE.md rule 5). */
export async function enqueueMessage(
  companyId: Id,
  workerId: Id,
  params: TemplateParams,
  { urgent = false, dedupeKey, now = Date.now() }: EnqueueOptions = {},
): Promise<Message> {
  const s = store();
  const worker = s.workers.find((w) => w.id === workerId && w.companyId === companyId && !w.archivedAt);
  if (!worker) throw new Error("worker_not_found");
  if (dedupeKey) {
    const existing = s.messages.find((m) => m.companyId === companyId && m.dedupeKey === dedupeKey);
    if (existing) return existing;
  }
  const settings = await getSettings(companyId);
  const sendAfter =
    urgent && worker.replacementOptIn
      ? now
      : quietRelease(now, settings.quietStart, settings.quietEnd, settings.timezone);
  const message: Message = {
    id: newId("msg"),
    companyId,
    workerId,
    kind: params.kind,
    channel: worker.channel,
    body: renderMessage(params, worker.language),
    status: "queued",
    createdAt: iso(now),
    sendAfter: iso(sendAfter),
    sentAt: null,
    providerId: null,
    error: null,
    dedupeKey: dedupeKey ?? null,
  };
  s.messages.push(message);
  return message;
}

/** Sends every queued message that is due. WhatsApp failures fall back to SMS when the company allows it. */
export async function deliverDue(companyId: Id, now = Date.now()): Promise<{ sent: number; failed: number }> {
  const s = store();
  const settings = await getSettings(companyId);
  let sent = 0;
  let failed = 0;
  const due = s.messages.filter(
    (m) => m.companyId === companyId && m.status === "queued" && Date.parse(m.sendAfter) <= now,
  );
  for (const m of due) {
    const worker = s.workers.find((w) => w.id === m.workerId && w.companyId === companyId);
    if (!worker || worker.archivedAt) {
      Object.assign(m, { status: "failed", error: "worker_archived" });
      failed++;
      continue;
    }
    const channels = m.channel === "whatsapp" && settings.smsFallback ? (["whatsapp", "sms"] as const) : [m.channel];
    let lastError = "send_failed";
    for (const channel of channels) {
      try {
        const { providerId } = await provider().send(channel, worker.phone, m.body);
        Object.assign(m, { status: "sent", channel, providerId, sentAt: iso(now), error: null });
        break;
      } catch (e) {
        lastError = e instanceof Error ? e.message : "send_failed";
      }
    }
    if (m.status === "sent") sent++;
    else {
      Object.assign(m, { status: "failed", error: lastError });
      failed++;
    }
  }
  return { sent, failed };
}

export async function listMessages(companyId: Id, opts: { workerId?: Id; limit?: number } = {}): Promise<Message[]> {
  // Newest first; for equal times, the one added later first.
  return store()
    .messages.filter((m) => m.companyId === companyId && (!opts.workerId || m.workerId === opts.workerId))
    .map((m, i) => ({ m, i }))
    .sort((a, b) => b.m.createdAt.localeCompare(a.m.createdAt) || b.i - a.i)
    .map(({ m }) => m)
    .slice(0, opts.limit ?? 100);
}
