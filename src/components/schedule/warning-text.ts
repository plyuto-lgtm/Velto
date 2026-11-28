import type { ScheduleWarning } from "@/lib/schedule-warnings";
import { weekdayOf } from "@/lib/time";

type Ctx = {
  workers: { id: string; name: string }[];
  sites: { id: string; name: string }[];
  shifts: { id: string; date: string; start: string; end: string; siteId: string }[];
};

/** Translate callback for namespace `schedule` (message keys relative to the root). */
export type WarningT = (key: string, values?: Record<string, string | number>) => string;

/** Number with at most one decimal, in the active locale. */
export type FormatHours = (n: number) => string;

/** One-line description of a schedule warning, in the language `t` translates to. */
export function warningText(w: ScheduleWarning, ctx: Ctx, t: WarningT, formatHours: FormatHours): string {
  const worker = (id: string) => ctx.workers.find((x) => x.id === id)?.name ?? t("warning.fallbackWorker");
  const site = (id: string) => ctx.sites.find((x) => x.id === id)?.name ?? t("warning.fallbackSite");
  const when = (id: string) => {
    const s = ctx.shifts.find((x) => x.id === id);
    return s ? `${t(`weekday.lower.${weekdayOf(s.date)}`)} ${s.start}` : "";
  };

  switch (w.kind) {
    case "double_booking":
      return t("warning.doubleBooking", { worker: worker(w.workerId), when: when(w.shiftIds[0]) });
    case "worker_over_hours":
      return t("warning.workerOverHours", {
        worker: worker(w.workerId),
        planned: formatHours(w.planned),
        contract: formatHours(w.contract),
      });
    case "site_over_hours":
      return t("warning.siteOverHours", {
        site: site(w.siteId),
        planned: formatHours(w.planned),
        contract: formatHours(w.contract),
      });
    case "uncovered": {
      const s = ctx.shifts.find((x) => x.id === w.shiftId);
      const name = s ? site(s.siteId) : t("warning.fallbackSite");
      const at = when(w.shiftId);
      return at ? t("warning.uncovered", { site: name, when: at }) : t("warning.uncoveredNoWhen", { site: name });
    }
  }
}
