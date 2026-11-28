import type { Weekday } from "@/server/types";

export const WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7];

/** Single-letter labels, Monday first. // i18n */
export const WEEKDAY_LETTERS: Record<Weekday, string> = {
  1: "S",
  2: "T",
  3: "Q",
  4: "Q",
  5: "S",
  6: "S",
  7: "D",
};

/** Short labels for toggles. // i18n */
export const WEEKDAY_SHORT: Record<Weekday, string> = {
  1: "Seg",
  2: "Ter",
  3: "Qua",
  4: "Qui",
  5: "Sex",
  6: "Sáb",
  7: "Dom",
};

/** Full PT-PT names. // i18n */
export const WEEKDAY_NAMES: Record<Weekday, string> = {
  1: "Segunda-feira",
  2: "Terça-feira",
  3: "Quarta-feira",
  4: "Quinta-feira",
  5: "Sexta-feira",
  6: "Sábado",
  7: "Domingo",
};

export function weekdayNames(days: readonly Weekday[]): string[] {
  return WEEKDAYS.filter((d) => days.includes(d)).map((d) => WEEKDAY_NAMES[d]);
}

/** "+351912345678" -> "+351 912 345 678". Other numbers are returned unchanged. */
export function formatPhone(e164: string): string {
  const m = /^\+351(\d{3})(\d{3})(\d{3})$/.exec(e164);
  return m ? `+351 ${m[1]} ${m[2]} ${m[3]}` : e164;
}
