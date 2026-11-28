import { normalize } from "./parse-csv";

export type ImportKind = "sites" | "workers" | "schedule";

type Column = { key: string; header: string; aliases?: string[]; example: string; required: boolean };

// i18n: headers are what owners see in the template file.
export const TEMPLATES: Record<ImportKind, Column[]> = {
  sites: [
    { key: "name", header: "Local", aliases: ["nome", "site"], example: "Escritório Alfa", required: true },
    { key: "client", header: "Cliente", aliases: ["client"], example: "Cliente Alfa, Lda", required: true },
    {
      key: "address",
      header: "Morada",
      aliases: ["endereco", "address"],
      example: "Rua Exemplo 1, Lisboa",
      required: true,
    },
    { key: "hours", header: "Horas por mês", aliases: ["horas mes", "horas"], example: "60", required: false },
    {
      key: "notes",
      header: "Notas de acesso",
      aliases: ["acesso", "notas"],
      example: "Chave na receção",
      required: false,
    },
  ],
  workers: [
    { key: "name", header: "Nome", aliases: ["trabalhador", "name"], example: "Trabalhador Exemplo", required: true },
    {
      key: "phone",
      header: "Telemóvel",
      aliases: ["telefone", "telemovel", "phone"],
      example: "912345678",
      required: true,
    },
    { key: "language", header: "Língua", aliases: ["lingua", "idioma", "language"], example: "PT", required: false },
    { key: "hours", header: "Horas por semana", aliases: ["horas semana", "horas"], example: "20", required: false },
    {
      key: "days",
      header: "Dias disponíveis",
      aliases: ["dias", "disponibilidade"],
      example: "seg,ter,qua,qui,sex",
      required: false,
    },
    { key: "channel", header: "Canal", aliases: ["channel"], example: "WhatsApp", required: false },
  ],
  schedule: [
    { key: "site", header: "Local", aliases: ["site"], example: "Escritório Alfa", required: true },
    {
      key: "worker",
      header: "Trabalhador",
      aliases: ["nome", "worker"],
      example: "Trabalhador Exemplo",
      required: false,
    },
    { key: "days", header: "Dias", aliases: ["dias da semana"], example: "seg,qua,sex", required: true },
    { key: "start", header: "Início", aliases: ["inicio", "entrada", "start"], example: "07:00", required: true },
    { key: "end", header: "Fim", aliases: ["saida", "end"], example: "10:00", required: true },
    {
      key: "from",
      header: "Desde",
      aliases: ["inicio em", "a partir de", "from"],
      example: "2026-12-07",
      required: true,
    },
  ],
};

/** Maps header cells to column keys. Unknown headers are ignored. */
export function mapHeaders(kind: ImportKind, headers: string[]): { map: (string | null)[]; missing: string[] } {
  const cols = TEMPLATES[kind];
  const map = headers.map((h) => {
    const n = normalize(h);
    return cols.find((c) => normalize(c.header) === n || c.aliases?.some((a) => normalize(a) === n))?.key ?? null;
  });
  const missing = cols.filter((c) => c.required && !map.includes(c.key)).map((c) => c.header);
  return { map, missing };
}

const WEEKDAYS: Record<string, number> = {
  seg: 1,
  segunda: 1,
  mon: 1,
  ter: 2,
  terca: 2,
  tue: 2,
  qua: 3,
  quarta: 3,
  wed: 3,
  qui: 4,
  quinta: 4,
  thu: 4,
  sex: 5,
  sexta: 5,
  fri: 5,
  sab: 6,
  sabado: 6,
  sat: 6,
  dom: 7,
  domingo: 7,
  sun: 7,
};

/** "seg,qua,sex", "seg-sex", "segunda a sexta", "sáb e dom". Returns null if any part is unknown. */
export function parseWeekdays(v: string): number[] | null {
  const out = new Set<number>();
  const parts = normalize(v)
    .replace(/-feira/g, "")
    .replace(/\s+a\s+/g, "-")
    .split(/[,;/\s]+/)
    .filter((p) => p && p !== "e");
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

export function templateCsv(kind: ImportKind): string {
  const cols = TEMPLATES[kind];
  const line = (cells: string[]) => cells.map((c) => (/[;"]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(";");
  return "﻿" + [line(cols.map((c) => c.header)), line(cols.map((c) => c.example))].join("\r\n") + "\r\n";
}
