// Calendar helpers. Storage is UTC (ISO strings); display and planning use the
// company time zone (default Europe/Lisbon). Local dates are "YYYY-MM-DD" strings,
// local times "HH:MM". A week is identified by its Monday's local date.

export const DEFAULT_TZ = "Europe/Lisbon";

const pad = (n: number) => String(n).padStart(2, "0");

function parts(epochMs: number, tz: string) {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const p = Object.fromEntries(fmt.formatToParts(new Date(epochMs)).map((x) => [x.type, x.value]));
  return { y: +p.year!, m: +p.month!, d: +p.day!, h: +p.hour!, mi: +p.minute! };
}

/** Offset of tz from UTC at a given instant, in ms. */
function offsetMs(epochMs: number, tz: string): number {
  const p = parts(epochMs, tz);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi) - Math.floor(epochMs / 60000) * 60000;
}

/** Local date + time in tz → UTC ISO string. */
export function zonedToUtc(date: string, time: string, tz = DEFAULT_TZ): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const [h, mi] = time.split(":").map(Number) as [number, number];
  const guess = Date.UTC(y, m - 1, d, h, mi);
  let epoch = guess - offsetMs(guess, tz);
  epoch = guess - offsetMs(epoch, tz);
  return new Date(epoch).toISOString();
}

/** UTC ISO string → local date and time in tz. */
export function utcToZoned(iso: string, tz = DEFAULT_TZ): { date: string; time: string } {
  const p = parts(Date.parse(iso), tz);
  return { date: `${p.y}-${pad(p.m)}-${pad(p.d)}`, time: `${pad(p.h)}:${pad(p.mi)}` };
}

/** Adds days to a local date string. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** ISO weekday of a local date: 1 = Monday … 7 = Sunday. */
export function weekdayOf(date: string): 1 | 2 | 3 | 4 | 5 | 6 | 7 {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return (wd === 0 ? 7 : wd) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
}

/** Monday of the week that contains date. */
export function weekStart(date: string): string {
  return addDays(date, 1 - weekdayOf(date));
}

/** The 7 local dates of the week starting at monday. */
export function weekDates(monday: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** Today's local date in tz. */
export function todayIn(tz = DEFAULT_TZ, now = Date.now()): string {
  return utcToZoned(new Date(now).toISOString(), tz).date;
}

export function isLocalDate(v: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && addDays(v, 0) === v;
}

export function isLocalTime(v: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

/** Start/end instants for a shift planned on a local date. An end at or before the start ends next day. */
export function shiftInstants(date: string, start: string, end: string, tz = DEFAULT_TZ) {
  const endDate = end <= start ? addDays(date, 1) : date;
  return { startsAt: zonedToUtc(date, start, tz), endsAt: zonedToUtc(endDate, end, tz) };
}

export function hoursBetween(startsAt: string, endsAt: string): number {
  return (Date.parse(endsAt) - Date.parse(startsAt)) / 3_600_000;
}
