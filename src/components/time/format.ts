/** "12,5 h" (PT) / "12.5 h" (EN) */
export function formatHours(h: number, locale: string = "pt-PT"): string {
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(h)} h`;
}

/** Signed difference: "+1,5 h", "−2 h" (true minus), "0 h". */
export function formatDiff(h: number, locale: string = "pt-PT"): string {
  const rounded = Math.round(h * 10) / 10;
  const signed = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, signDisplay: "exceptZero" });
  return `${signed.format(rounded).replace("-", "−")} h`;
}

export function isMonth(v: string | undefined): v is string {
  return !!v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
}

/** "2026-11" -> "novembro de 2026" (PT) / "November 2026" (EN) */
export function monthLabel(month: string, locale: string = "pt-PT"): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
}
