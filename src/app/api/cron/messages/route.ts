import { timingSafeEqual } from "node:crypto";

import { runMessaging } from "@/server/messaging/notify";

export const dynamic = "force-dynamic";

function authorized(header: string | null): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Called by Vercel Cron every 15 minutes: queues tomorrow's reminders and sends what is due. */
export async function GET(request: Request) {
  if (!authorized(request.headers.get("authorization"))) {
    return new Response("Unauthorized", { status: 401 });
  }
  const result = await runMessaging();
  return Response.json(result);
}
