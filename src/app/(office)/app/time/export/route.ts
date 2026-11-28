import { FLAG_LABEL } from "@/components/time/format";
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
      r.flags.map((f) => FLAG_LABEL[f]).join(", "),
    ]);
    // i18n: column headers
    csv = toCsv(["Trabalhador", "Data", "Local", "Entrada", "Saída", "Horas", "Horas previstas", "Notas"], rows);
  } else {
    const rows = (await monthSummary(companyId, month)).map((r) => [
      r.name,
      r.plannedHours,
      r.workedHours,
      r.absences,
      r.toReview,
    ]);
    // i18n: column headers
    csv = toCsv(["Trabalhador", "Horas previstas", "Horas trabalhadas", "Faltas", "Por rever"], rows);
  }
  const file = `velto-horas-${month}${detail ? "-detalhe" : ""}.csv`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${file}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
