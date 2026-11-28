import { ReportForm } from "@/components/worker/report-form";
import { addDays, todayIn } from "@/lib/time";
import { siteById, workerShifts } from "@/server/repo/worker-app";
import { requireWorker } from "@/server/worker-session";

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ site?: string; shift?: string }>;
}) {
  const { site, shift } = await searchParams;
  const { workerId, companyId } = await requireWorker();
  const today = todayIn();
  const shifts = await workerShifts(companyId, workerId, addDays(today, -7), addDays(today, 7));

  const options: { id: string; name: string }[] = [];
  for (const id of new Set(shifts.map((s) => s.siteId))) {
    const s = await siteById(companyId, id);
    if (s) options.push({ id: s.id, name: s.name });
  }
  // A ?site that the worker has no shift at is still honoured if it exists in their company.
  if (site && !options.some((o) => o.id === site)) {
    const s = await siteById(companyId, site);
    if (s) options.push({ id: s.id, name: s.name });
  }

  const fixedSite = site && options.some((o) => o.id === site) ? site : null;
  return <ReportForm sites={options} siteId={fixedSite} shiftId={shift ?? null} />;
}
