import type { Weekday } from "@/server/types";

export const WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7];

/** Key suffix into `workers.weekdays.{letter,short,long}`. */
export function weekdayKey(d: Weekday): `d${Weekday}` {
  return `d${d}`;
}

/** Full names of the given days in week order, using a translate-by-day function. */
export function weekdayNames(days: readonly Weekday[], nameOf: (d: Weekday) => string): string[] {
  return WEEKDAYS.filter((d) => days.includes(d)).map(nameOf);
}

/** "+351912345678" -> "+351 912 345 678". Other numbers are returned unchanged. */
export function formatPhone(e164: string): string {
  const m = /^\+351(\d{3})(\d{3})(\d{3})$/.exec(e164);
  return m ? `+351 ${m[1]} ${m[2]} ${m[3]}` : e164;
}
