import { getTranslations } from "next-intl/server";

import { toCsv } from "@/lib/csv";
import { monthSummary, timeRecords, monthRange } from "@/server/repo/time-records";
import { store } from "@/server/mock-store";
import { requireOwner } from "@/server/session";
import { utcToZoned } from "@/lib/time";

export const dynamic = "force-dynamic";

/**
 * GET ?month=YYYY-MM[&detail=1] → CSV for the accountant. Summary per worker by default,
 * every check-in/out with `detail=1`. Phone numbers are never exported.
 */
export async function GET(request: Request) {
  const { companyId } = await requireOwner();
  const t = await getTranslations("time");
  const url = new URL(request.url);
  const month = url.searchParams.get("month") ?? "";
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return new Response("Bad month", { status: 400 });
  const detail = url.searchParams.get("detail") === "1";
  let csv: string;
  if (detail) {
    const s = store();
    const { from, to } = monthRange(month);
    const name = (id: string) => s.workers.find((w) => w.id === id && w.companyId === companyId)?.name ?? "";
    const site = (id: string) => s.sites.find((x) => x.id === id && x.companyId === companyId)?.name ?? "";
    const time = (iso: string | null) => (iso ? utcToZoned(iso).time : "");
    const rows = (await timeRecords(companyId, { from, to })).map((r) => [
      name(r.workerId),
      r.date,
      site(r.siteId),
      time(r.in),
      time(r.out),
      r.roundedHours,
      r.plannedHours ?? "",
      r.flags.map((f) => t(`flags.${f}`)).join(", "),
    ]);
    csv = toCsv(
      [
        t("export.detailHeaders.worker"),
        t("export.detailHeaders.date"),
        t("export.detailHeaders.site"),
        t("export.detailHeaders.in"),
        t("export.detailHeaders.out"),
        t("export.detailHeaders.hours"),
        t("export.detailHeaders.planned"),
        t("export.detailHeaders.notes"),
      ],
      rows,
    );
  } else {
    const rows = (await monthSummary(companyId, month)).map((r) => [
      r.name,
      r.plannedHours,
      r.workedHours,
      r.absences,
      r.toReview,
    ]);
    csv = toCsv(
      [
        t("export.summaryHeaders.worker"),
        t("export.summaryHeaders.planned"),
        t("export.summaryHeaders.worked"),
        t("export.summaryHeaders.absences"),
        t("export.summaryHeaders.toReview"),
      ],
      rows,
    );
  }
  const file = detail ? t("export.fileDetail", { month }) : t("export.fileSummary", { month });
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${file}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
