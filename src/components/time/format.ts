const hoursFormat = new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 1 });
const signedFormat = new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 1, signDisplay: "exceptZero" });

/** "12,5 h" */
export function formatHours(h: number): string {
  return `${hoursFormat.format(h)} h`;
}

/** Signed difference: "+1,5 h", "−2 h" (true minus), "0 h". */
export function formatDiff(h: number): string {
  const rounded = Math.round(h * 10) / 10;
  return `${signedFormat.format(rounded).replace("-", "−")} h`;
}

export function isMonth(v: string | undefined): v is string {
  return !!v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
}

/** "2026-11" -> "novembro de 2026" */
export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return new Intl.DateTimeFormat("pt-PT", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
}

export const FLAG_LABEL = {
  missing_out: "Falta saída", // i18n
  no_shift: "Sem turno", // i18n
  edited: "Editado", // i18n
  long: "Mais de 12 h", // i18n
} as const;
