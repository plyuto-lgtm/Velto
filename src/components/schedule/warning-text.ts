import type { ScheduleWarning } from "@/lib/schedule-warnings";

type Ctx = {
  workers: { id: string; name: string }[];
  sites: { id: string; name: string }[];
  shifts: { id: string; date: string; start: string; end: string; siteId: string }[];
};

// i18n: PT-PT placeholder copy
const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function weekday(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return WEEKDAYS[new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay()]!;
}

export function formatHours(n: number): string {
  const r = Math.round(n * 10) / 10;
  return String(r).replace(".", ",");
}

/** PT-PT one-line description of a schedule warning. */
export function warningText(w: ScheduleWarning, ctx: Ctx): string {
  const worker = (id: string) => ctx.workers.find((x) => x.id === id)?.name ?? "Trabalhador";
  const site = (id: string) => ctx.sites.find((x) => x.id === id)?.name ?? "Local";
  const when = (id: string) => {
    const s = ctx.shifts.find((x) => x.id === id);
    return s ? `${weekday(s.date)} ${s.start}` : "";
  };

  switch (w.kind) {
    case "double_booking": // i18n
      return `${worker(w.workerId)} tem dois turnos ao mesmo tempo (${when(w.shiftIds[0])})`;
    case "worker_over_hours": // i18n
      return `${worker(w.workerId)}: ${formatHours(w.planned)} h planeadas, contrato ${formatHours(w.contract)} h`;
    case "site_over_hours": // i18n
      return `${site(w.siteId)}: ${formatHours(w.planned)} h planeadas este mês, contrato ${formatHours(w.contract)} h`;
    case "uncovered": {
      // i18n
      const s = ctx.shifts.find((x) => x.id === w.shiftId);
      return `Turno sem trabalhador: ${s ? site(s.siteId) : "Local"}, ${when(w.shiftId)}`.replace(/, $/, "");
    }
  }
}
