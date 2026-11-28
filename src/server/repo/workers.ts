import type { WorkerInput } from "@/lib/validation/worker";

import { newId, store } from "../mock-store";
import type { Id, Weekday, Worker } from "../types";

export async function listWorkers(companyId: Id): Promise<Worker[]> {
  return store()
    .workers.filter((w) => w.companyId === companyId && w.archivedAt === null)
    .sort((a, b) => a.name.localeCompare(b.name, "pt"));
}

export async function getWorker(companyId: Id, workerId: Id): Promise<Worker | null> {
  return (await listWorkers(companyId)).find((w) => w.id === workerId) ?? null;
}

export async function createWorker(companyId: Id, input: WorkerInput): Promise<Worker> {
  if (store().workers.some((w) => w.companyId === companyId && w.phone === input.phone && !w.archivedAt)) {
    throw new Error("phone_taken");
  }
  const worker: Worker = {
    id: newId("worker"),
    companyId,
    ...input,
    availability: input.availability as Weekday[],
    inviteStatus: "not_sent",
    calendarToken: crypto.randomUUID(),
    archivedAt: null,
  };
  store().workers.push(worker);
  return worker;
}

function findWorker(companyId: Id, workerId: Id): Worker {
  const worker = store().workers.find((w) => w.id === workerId && w.companyId === companyId);
  if (!worker) throw new Error("worker_not_found");
  return worker;
}

export async function updateWorker(companyId: Id, workerId: Id, input: WorkerInput): Promise<Worker> {
  const worker = findWorker(companyId, workerId);
  if (
    store().workers.some(
      (w) => w.companyId === companyId && w.phone === input.phone && w.id !== workerId && !w.archivedAt,
    )
  ) {
    throw new Error("phone_taken");
  }
  Object.assign(worker, { ...input, availability: input.availability as Weekday[] });
  return worker;
}

export async function archiveWorker(companyId: Id, workerId: Id): Promise<void> {
  findWorker(companyId, workerId).archivedAt = new Date().toISOString();
}

/** M3 sends the SMS. For now it only marks the invite as sent. */
export async function markInviteSent(companyId: Id, workerId: Id): Promise<void> {
  const worker = findWorker(companyId, workerId);
  if (worker.inviteStatus === "not_sent") worker.inviteStatus = "sent";
}
