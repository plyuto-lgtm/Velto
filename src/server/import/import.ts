import { parseCsv, normalize } from "@/lib/import/parse-csv";
import { type ImportKind, mapHeaders, parseDate, parseNumber, parseTime, parseWeekdays } from "@/lib/import/templates";
import { addDays, weekdayOf } from "@/lib/time";
import { phoneSchema } from "@/lib/validation/worker";

import { store } from "../mock-store";
import { createShift } from "../repo/schedule";
import { createClient, createSite } from "../repo/sites";
import { createWorker } from "../repo/workers";
import type { Id, Weekday, WorkerLanguage } from "../types";

export const MAX_ROWS = 500;

type SitePlan = { kind: "sites"; name: string; client: string; address: string; hours: number; notes: string | null };
type WorkerPlan = {
  kind: "workers";
  name: string;
  phone: string;
  language: WorkerLanguage;
  hours: number;
  days: Weekday[];
  channel: "whatsapp" | "sms";
};
type SchedulePlan = {
  kind: "schedule";
  siteId: Id;
  workerId: Id | null;
  days: Weekday[];
  start: string;
  end: string;
  from: string;
};
type Plan = SitePlan | WorkerPlan | SchedulePlan;

/**
 * Row error: a code the UI translates (`setup.import.errors.<code>`) and, for some codes,
 * the key of the column it is about (translated with the owner's column headers).
 */
export type ImportError = {
  code:
    | "required"
    | "phone"
    | "phoneTaken"
    | "phoneTwice"
    | "number"
    | "days"
    | "time"
    | "date"
    | "site"
    | "worker"
    | "siteExists";
  column?: string;
};

export type PreviewRow = { line: number; cells: Record<string, string>; errors: ImportError[] };

export type Preview = {
  kind: ImportKind;
  /** Keys of required columns missing from the file. */
  missingHeaders: string[];
  rows: PreviewRow[];
  valid: number;
  tooMany: boolean;
};

const E = {
  required: (column: string): ImportError => ({ code: "required", column }),
  phone: { code: "phone" } as ImportError,
  phoneTaken: { code: "phoneTaken" } as ImportError,
  phoneTwice: { code: "phoneTwice" } as ImportError,
  number: (column: string): ImportError => ({ code: "number", column }),
  days: { code: "days" } as ImportError,
  time: (column: string): ImportError => ({ code: "time", column }),
  date: { code: "date" } as ImportError,
  site: { code: "site" } as ImportError,
  worker: { code: "worker" } as ImportError,
  siteExists: { code: "siteExists" } as ImportError,
};

function plan(companyId: Id, kind: ImportKind, cells: Record<string, string>, seen: Set<string>): Plan | ImportError[] {
  const s = store();
  const errors: ImportError[] = [];
  const v = (k: string) => cells[k] ?? "";
  const need = (k: string) => {
    if (!v(k)) errors.push(E.required(k));
    return v(k);
  };
  if (kind === "sites") {
    const name = need("name");
    const client = need("client");
    const address = need("address");
    const hours = v("hours") ? parseNumber(v("hours")) : 0;
    if (hours === null || hours < 0) errors.push(E.number("hours"));
    const key = normalize(name);
    if (
      name &&
      (seen.has(key) || s.sites.some((x) => x.companyId === companyId && !x.archivedAt && normalize(x.name) === key))
    ) {
      errors.push(E.siteExists);
    }
    seen.add(key);
    return errors.length ? errors : { kind, name, client, address, hours: hours ?? 0, notes: v("notes") || null };
  }
  if (kind === "workers") {
    const name = need("name");
    const phoneRaw = need("phone");
    const phone = phoneSchema.safeParse(phoneRaw);
    if (phoneRaw && !phone.success) errors.push(E.phone);
    if (phone.success) {
      if (seen.has(phone.data)) errors.push(E.phoneTwice);
      else if (s.workers.some((w) => w.companyId === companyId && !w.archivedAt && w.phone === phone.data)) {
        errors.push(E.phoneTaken);
      }
      seen.add(phone.data);
    }
    const hours = v("hours") ? parseNumber(v("hours")) : 0;
    if (hours === null || hours < 0 || hours > 60) errors.push(E.number("hours"));
    const days = v("days") ? parseWeekdays(v("days")) : [1, 2, 3, 4, 5];
    if (!days) errors.push(E.days);
    const lang = normalize(v("language"));
    const language: WorkerLanguage = lang.startsWith("en") || lang === "ingles" ? "en" : "pt-PT";
    const channel = normalize(v("channel")) === "sms" ? "sms" : "whatsapp";
    if (errors.length || !phone.success) return errors;
    return { kind, name, phone: phone.data, language, hours: hours ?? 0, days: days as Weekday[], channel };
  }
  // schedule
  const siteName = need("site");
  const site = s.sites.find(
    (x) => x.companyId === companyId && !x.archivedAt && normalize(x.name) === normalize(siteName),
  );
  if (siteName && !site) errors.push(E.site);
  const workerName = v("worker");
  const worker = workerName
    ? s.workers.find((w) => w.companyId === companyId && !w.archivedAt && normalize(w.name) === normalize(workerName))
    : null;
  if (workerName && !worker) errors.push(E.worker);
  const days = need("days") ? parseWeekdays(v("days")) : null;
  if (v("days") && !days) errors.push(E.days);
  const start = need("start") ? parseTime(v("start")) : null;
  if (v("start") && !start) errors.push(E.time("start"));
  const end = need("end") ? parseTime(v("end")) : null;
  if (v("end") && !end) errors.push(E.time("end"));
  const from = need("from") ? parseDate(v("from")) : null;
  if (v("from") && !from) errors.push(E.date);
  if (errors.length || !site || !days || !start || !end || !from) return errors;
  return { kind, siteId: site.id, workerId: worker?.id ?? null, days: days as Weekday[], start, end, from };
}

function analyse(companyId: Id, kind: ImportKind, text: string) {
  const [header = [], ...body] = parseCsv(text);
  const { map, missing } = mapHeaders(kind, header);
  const seen = new Set<string>();
  const rows = body.slice(0, MAX_ROWS).map((cellsArr, i) => {
    const cells: Record<string, string> = {};
    map.forEach((key, j) => {
      if (key) cells[key] = cellsArr[j] ?? "";
    });
    const result = missing.length ? [] : plan(companyId, kind, cells, seen);
    return {
      line: i + 2,
      cells,
      plan: Array.isArray(result) ? null : result,
      errors: Array.isArray(result) ? result : [],
    };
  });
  return { missing, rows, tooMany: body.length > MAX_ROWS };
}

/** Checks a file without changing anything. */
export async function previewImport(companyId: Id, kind: ImportKind, text: string): Promise<Preview> {
  const { missing, rows, tooMany } = analyse(companyId, kind, text);
  return {
    kind,
    missingHeaders: missing,
    rows: rows.map(({ line, cells, errors }) => ({ line, cells, errors })),
    valid: missing.length ? 0 : rows.filter((r) => r.plan).length,
    tooMany,
  };
}

/** First date on or after `from` that falls on one of the weekdays. */
function firstDate(from: string, days: Weekday[]): string {
  let d = from;
  while (!days.includes(weekdayOf(d))) d = addDays(d, 1);
  return d;
}

/** Imports the valid rows (re-checked now) and skips the rest. */
export async function applyImport(
  companyId: Id,
  kind: ImportKind,
  text: string,
): Promise<{ created: number; skipped: number }> {
  const { missing, rows } = analyse(companyId, kind, text);
  if (missing.length) throw new Error("import_headers");
  let created = 0;
  for (const { plan: p } of rows) {
    if (!p) continue;
    if (p.kind === "sites") {
      const s = store();
      const client =
        s.clients.find((c) => c.companyId === companyId && normalize(c.name) === normalize(p.client)) ??
        (await createClient(companyId, { name: p.client, nif: null, contact: null }));
      await createSite(companyId, {
        clientId: client.id,
        name: p.name,
        address: p.address,
        contractHoursMonth: p.hours,
        accessNotes: p.notes,
      });
    } else if (p.kind === "workers") {
      await createWorker(companyId, {
        name: p.name,
        phone: p.phone,
        language: p.language,
        contractHoursWeek: p.hours,
        availability: p.days,
        channel: p.channel,
      });
    } else {
      await createShift(
        companyId,
        {
          siteId: p.siteId,
          workerId: p.workerId,
          date: firstDate(p.from, p.days),
          start: p.start,
          end: p.end,
          note: null,
        },
        { weekdays: p.days, until: null },
      );
    }
    created++;
  }
  return { created, skipped: rows.length - created };
}

/** How far setup has got, for the wizard and the Today call to action. */
export async function setupProgress(companyId: Id) {
  const s = store();
  const sites = s.sites.filter((x) => x.companyId === companyId && !x.archivedAt).length;
  const workers = s.workers.filter((x) => x.companyId === companyId && !x.archivedAt);
  return {
    sites,
    workers: workers.length,
    rules: s.rules.filter((r) => r.companyId === companyId).length,
    invitesPending: workers.filter((w) => w.inviteStatus === "not_sent").length,
  };
}
