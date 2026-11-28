import { buildCalendar, shiftToEvent } from "@/lib/ics";
import { addDays, todayIn } from "@/lib/time";
import { listChecklist } from "@/server/repo/sites";
import { siteById, workerByCalendarToken, workerShifts } from "@/server/repo/worker-app";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token: raw } = await params;
  const token = raw.replace(/\.ics$/i, "");
  const worker = await workerByCalendarToken(token);
  if (!worker) return new Response("Not found", { status: 404 });

  const today = todayIn();
  const shifts = await workerShifts(worker.companyId, worker.id, addDays(today, -30), addDays(today, 60));
  const origin = new URL(req.url).origin;
  const events = [];
  for (const shift of shifts) {
    const site = await siteById(worker.companyId, shift.siteId);
    if (!site) continue;
    const checklist = (await listChecklist(worker.companyId, site.id)).map((i) => i.task);
    events.push(shiftToEvent(shift, site, { baseUrl: origin, checklist }));
  }

  return new Response(buildCalendar({ name: "Velto · Turnos", events }), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Cache-Control": "private, max-age=900",
      "Content-Disposition": 'inline; filename="velto.ics"',
    },
  });
}
