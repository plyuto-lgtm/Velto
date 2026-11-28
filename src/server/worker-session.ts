import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { resolveDevice } from "./repo/worker-app";

export const WORKER_COOKIE = "velto_device";

export type WorkerSession = NonNullable<Awaited<ReturnType<typeof resolveDevice>>>;

export async function getWorker(): Promise<WorkerSession | null> {
  const token = (await cookies()).get(WORKER_COOKIE)?.value;
  return token ? resolveDevice(token) : null;
}

/** For worker pages: no trusted device → the "open your link" screen. */
export async function requireWorker(): Promise<WorkerSession> {
  const session = await getWorker();
  if (!session) redirect("/w/no-access");
  return session;
}

export async function setWorkerCookie(token: string, expiresAt: string) {
  (await cookies()).set(WORKER_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
}
