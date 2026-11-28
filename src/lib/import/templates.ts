import { normalize } from "./parse-csv";

export type ImportKind = "sites" | "workers" | "schedule";

export type ImportLocale = "pt-PT" | "en";

type Localized = Record<ImportLocale, string>;

type Column = {
  key: string;
  /** Header shown in the template file, per owner locale. */
  header: Localized;
  /** Other accepted spellings (PT and EN), matched without accents or case. */
  aliases?: string[];
  example: Localized;
  required: boolean;
};

const same = (v: string): Localized => ({ "pt-PT": v, en: v });

/** Column headers are accepted in PT and EN whatever the owner's locale. */
export const TEMPLATES: Record<ImportKind, Column[]> = {
  sites: [
    {
      key: "name",
      header: { "pt-PT": "Local", en: "Site" },
      aliases: ["nome", "site", "name", "local"],
      example: { "pt-PT": "Escritório Alfa", en: "Alpha Office" },
      required: true,
    },
    {
      key: "client",
      header: { "pt-PT": "Cliente", en: "Client" },
      aliases: ["client", "customer"],
      example: { "pt-PT": "Cliente Alfa, Lda", en: "Alpha Client, Ltd" },
      required: true,
    },
    {
      key: "address",
      header: { "pt-PT": "Morada", en: "Address" },
      aliases: ["endereco", "address"],
      example: { "pt-PT": "Rua Exemplo 1, Lisboa", en: "1 Example Street, Lisbon" },
      required: true,
    },
    {
      key: "hours",
      header: { "pt-PT": "Horas por mês", en: "Hours per month" },
      aliases: ["horas mes", "horas", "hours", "monthly hours"],
      example: same("60"),
      required: false,
    },
    {
      key: "notes",
      header: { "pt-PT": "Notas de acesso", en: "Access notes" },
      aliases: ["acesso", "notas", "notes", "access"],
      example: { "pt-PT": "Chave na receção", en: "Key at reception" },
      required: false,
    },
  ],
  workers: [
    {
      key: "name",
      header: { "pt-PT": "Nome", en: "Name" },
      aliases: ["trabalhador", "name", "worker"],
      example: { "pt-PT": "Trabalhador Exemplo", en: "Example Worker" },
      required: true,
    },
    {
      key: "phone",
      header: { "pt-PT": "Telemóvel", en: "Mobile" },
      aliases: ["telefone", "telemovel", "phone", "mobile phone", "phone number"],
      example: same("912345678"),
      required: true,
    },
    {
      key: "language",
      header: { "pt-PT": "Língua", en: "Language" },
      aliases: ["lingua", "idioma", "language"],
      example: { "pt-PT": "PT", en: "EN" },
      required: false,
    },
    {
      key: "hours",
      header: { "pt-PT": "Horas por semana", en: "Hours per week" },
      aliases: ["horas semana", "horas", "hours", "weekly hours"],
      example: same("20"),
      required: false,
    },
    {
      key: "days",
      header: { "pt-PT": "Dias disponíveis", en: "Available days" },
      aliases: ["dias", "disponibilidade", "days", "availability"],
      example: { "pt-PT": "seg,ter,qua,qui,sex", en: "mon,tue,wed,thu,fri" },
      required: false,
    },
    {
      key: "channel",
      header: { "pt-PT": "Canal", en: "Channel" },
      aliases: ["channel"],
      example: same("WhatsApp"),
      required: false,
    },
  ],
  schedule: [
    {
      key: "site",
      header: { "pt-PT": "Local", en: "Site" },
      aliases: ["site", "local"],
      example: { "pt-PT": "Escritório Alfa", en: "Alpha Office" },
      required: true,
    },
    {
      key: "worker",
      header: { "pt-PT": "Trabalhador", en: "Worker" },
      aliases: ["nome", "worker", "name"],
      example: { "pt-PT": "Trabalhador Exemplo", en: "Example Worker" },
      required: false,
    },
    {
      key: "days",
      header: { "pt-PT": "Dias", en: "Days" },
      aliases: ["dias da semana", "days", "weekdays"],
      example: { "pt-PT": "seg,qua,sex", en: "mon,wed,fri" },
      required: true,
    },
    {
      key: "start",
      header: { "pt-PT": "Início", en: "Start" },
      aliases: ["inicio", "entrada", "start", "start time"],
      example: same("07:00"),
      required: true,
    },
    {
      key: "end",
      header: { "pt-PT": "Fim", en: "End" },
      aliases: ["saida", "end", "end time"],
      example: same("10:00"),
      required: true,
    },
    {
      key: "from",
      header: { "pt-PT": "Desde", en: "From" },
      aliases: ["inicio em", "a partir de", "from", "start date", "starting"],
      example: same("2026-12-07"),
      required: true,
    },
  ],
};

/**
 * Maps header cells to column keys. Unknown headers are ignored.
 * `missing` holds the keys of required columns that were not found.
 */
export function mapHeaders(kind: ImportKind, headers: string[]): { map: (string | null)[]; missing: string[] } {
  const cols = TEMPLATES[kind];
  const map = headers.map((h) => {
    const n = normalize(h);
    return (
      cols.find(
        (c) =>
          normalize(c.header["pt-PT"]) === n ||
          normalize(c.header.en) === n ||
          c.aliases?.some((a) => normalize(a) === n),
      )?.key ?? null
    );
  });
  const missing = cols.filter((c) => c.required && !map.includes(c.key)).map((c) => c.key);
  return { map, missing };
}

const WEEKDAYS: Record<string, number> = {
  seg: 1,
  segunda: 1,
  mon: 1,
  monday: 1,
  ter: 2,
  terca: 2,
  tue: 2,
  tuesday: 2,
  qua: 3,
  quarta: 3,
  wed: 3,
  wednesday: 3,
  qui: 4,
  quinta: 4,
  thu: 4,
  thursday: 4,
  sex: 5,
  sexta: 5,
  fri: 5,
  friday: 5,
  sab: 6,
  sabado: 6,
  sat: 6,
  saturday: 6,
  dom: 7,
  domingo: 7,
  sun: 7,
  sunday: 7,
};

/** "seg,qua,sex", "seg-sex", "segunda a sexta", "sáb e dom", "mon-fri", "monday to friday". Returns null if any part is unknown. */
export function parseWeekdays(v: string): number[] | null {
  const out = new Set<number>();
  const parts = normalize(v)
    .replace(/-feira/g, "")
    .replace(/\s+(?:a|to|until)\s+/g, "-")
    .split(/[,;/\s]+/)
    .filter((p) => p && p !== "e" && p !== "and");
  for (const part of parts) {
    const range = part.split("-").map((p) => WEEKDAYS[p]);
    if (range.some((d) => d === undefined) || range.length > 2) return null;
    const [a, b = a] = range as [number, number?];
    for (let d = a; ; d = (d % 7) + 1) {
      out.add(d);
      if (d === b) break;
    }
  }
  return out.size ? [...out].sort() : null;
}

/** "7:00", "07h00", "7h" → "07:00". */
export function parseTime(v: string): string | null {
  const m = v
    .trim()
    .toLowerCase()
    .match(/^(\d{1,2})(?:[:h](\d{2})?)?h?$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] ?? "0");
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

/** "2026-12-07" or "07/12/2026" → "2026-12-07". */
export function parseDate(v: string): string | null {
  const s = v.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  return m ? `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}` : null;
}

/** Decimal comma or point. */
export function parseNumber(v: string): number | null {
  if (v.trim() === "") return null;
  const n = Number(v.trim().replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export function templateCsv(kind: ImportKind, locale: ImportLocale = "pt-PT"): string {
  const cols = TEMPLATES[kind];
  const line = (cells: string[]) => cells.map((c) => (/[;"]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(";");
  return (
    "﻿" + [line(cols.map((c) => c.header[locale])), line(cols.map((c) => c.example[locale]))].join("\r\n") + "\r\n"
  );
}
